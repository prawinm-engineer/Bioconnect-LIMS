"""Executable practice cases. Run with python -m unittest -v."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from lab import Lab, TECH, REVIEW
from instruments import DEVICES, parse, simulate

class PracticeTests(unittest.TestCase):
    def setUp(self):
        temp=TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path=Path(temp.name)/'test.sqlite3'
        self.lab=Lab(self.path,seed=False)
        self.sid=self.command('register',label='tube-a',device='HEM-01')['id']

    def command(self, op, role=TECH, **fields):
        command=dict(op=op,role=role)
        if getattr(self,'sid',None):
            command.update(id=self.sid,revision=self.state()['revision'])
        command.update(fields)
        return self.lab.execute(command)

    def state(self):
        return next(s for s in self.lab.snapshot()['samples'] if s['id']==self.sid)

    def acquire(self):
        raw=self.command('simulate')['raw']
        self.assertNotIn('error',self.command('import',raw=raw))
        self.assertEqual(self.state()['stage'],'Review')
        return raw

    def control(self,x,note=''):
        self.command('qc',device='HEM-01',value=x,note=note)
        return self.lab.snapshot()['controls'][-1]['verdict']

    def test_three_formats(self):
        for key in DEVICES:
            self.sid=self.command('register',device=key,label='tube-'+key)['id']
            self.acquire()
            self.command('approve',REVIEW,note='Values checked')
            self.assertEqual(self.state()['stage'],'Approved')

    def test_duplicate_label(self):
        with self.assertRaisesRegex(ValueError,'already'):
            self.command('register',label=' TUBE-A ',device='UV-01')

    def test_preview_is_unsaved(self):
        self.command('simulate')
        self.assertEqual(self.lab.snapshot()['runs'],[])

    def test_conversion(self):
        raw=simulate('HEM-01',self.sid)
        self.assertEqual(parse('HEM-01',self.sid,raw)[1]['Hb'],float(raw.splitlines()[1].split('|')[1])/10)

    def test_rejected_packet_is_audited(self):
        raw=simulate('HEM-01','SMP-WRONG')
        self.assertIn('mismatch',self.command('import',raw=raw)['error'])
        data=self.lab.snapshot()
        self.assertFalse(data['runs'])
        self.assertEqual(data['events'][0]['action'],'Import rejected')
        self.assertEqual(self.state()['stage'],'Registered')

    def test_invalid_units(self):
        packet=simulate('HEM-01',self.sid).replace('g/L','mg')
        self.assertIn('unit',self.command('import',raw=packet)['error'])

    def test_csv_rejects_header_and_extra_row(self):
        raw=simulate('UV-01',self.sid)
        for bad in (raw.replace('nm','mm'),raw+'\nextra'):
            with self.assertRaises(ValueError):
                parse('UV-01',self.sid,bad)

    def test_json_rejects_bad_numbers_and_duplicate_keys(self):
        raw=simulate('CF-01',self.sid)
        for bad in (raw.replace('300,','NaN,'),raw.replace('300,','true,'),raw.replace('{','{"rpm":5,')):
            with self.assertRaises(ValueError):
                parse('CF-01',self.sid,bad)

    def test_correction_preserves_source(self):
        raw=self.acquire()
        self.command('correct',field='Hb',value=16.3,note='Training correction')
        db=self.lab.snapshot()
        self.assertEqual(db['runs'][0]['raw'],raw)
        self.assertEqual(json.loads(db['runs'][0]['readings'])['Hb'],16.3)
        self.assertEqual(db['events'][0]['after_value'],'16.3')
        self.assertTrue(db['events'][0]['before_value'])

    def test_stale_approval(self):
        self.acquire()
        rev=self.state()['revision']
        self.command('correct',field='Hb',value=16.3,note='Training correction')
        with self.assertRaisesRegex(ValueError,'changed'):
            self.command('approve',REVIEW,revision=rev,note='Reviewed')

    def test_access_and_lock(self):
        self.acquire()
        with self.assertRaises(ValueError):
            self.command('approve',TECH,note='Invalid role')
        self.command('approve',REVIEW,note='Checked')
        with self.assertRaisesRegex(ValueError,'locked'):
            self.command('correct',field='Hb',value=16.3,note='Late correction')
        self.control(15)
        self.assertEqual(self.state()['stage'],'Approved')

    def test_duplicate_and_repeat(self):
        raw=self.acquire()
        self.command('return',REVIEW,note='Recheck source')
        self.assertIn('Duplicate',self.command('import',raw=raw)['error'])
        self.acquire()
        self.assertEqual(len(self.lab.snapshot()['runs']),2)

    def test_warning_blocks_approval(self):
        self.acquire()
        self.assertEqual(self.control(14.5),'Warning')
        with self.assertRaisesRegex(ValueError,'hold'):
            self.command('approve',REVIEW,note='Checked')
        self.assertEqual(self.control(14),'Pass')
        self.command('approve',REVIEW,note='Checked')

    def test_two_warnings_same_side(self):
        self.acquire()
        self.assertEqual(self.control(13.5),'Warning')
        self.assertEqual(self.control(13.5),'Fail')
        self.assertEqual(self.state()['stage'],'Repeat')
        self.assertEqual(self.lab.snapshot()['controls'][-1]['rule'],'2-2s')

    def test_different_sides(self):
        self.control(13.5)
        self.assertEqual(self.control(14.5),'Warning')

    def test_failure_and_recovery(self):
        self.acquire()
        self.assertEqual(self.control(14.7),'Fail')
        with self.assertRaises(ValueError):
            self.control(14)
        self.assertEqual(self.control(14,'Mock investigation complete'),'Pass')
        self.assertEqual(self.state()['stage'],'Repeat')
        self.acquire()

    def test_expiry_requires_control(self):
        self.command('expire',REVIEW,device='HEM-01',note='Practice expiry')
        raw=self.command('simulate')['raw']
        self.assertIn('overdue',self.command('import',raw=raw)['error'])
        self.command('renew',REVIEW,device='HEM-01',note='TEST-001')
        self.assertIn('hold',self.command('import',raw=raw)['error'])
        self.control(14)
        self.acquire()

    def test_reopen(self):
        self.acquire()
        self.lab=Lab(self.path)
        self.assertEqual(self.state()['stage'],'Review')
        self.assertEqual(len(self.lab.snapshot()['samples']),1)

if __name__=='__main__':
    unittest.main()
