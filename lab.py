"""Business rules. One local request owns one transaction at a time."""
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import sqlite3
import threading

from instruments import DEVICES, FIELDS, number, parse, require, simulate

ROOT = Path(__file__).resolve().parent
LOCK = threading.RLock()
TECH, REVIEW = 'Technician', 'Supervisor'

def now():
    return datetime.now(timezone.utc).isoformat(timespec='microseconds')

def day(delta=0):
    return (datetime.now(timezone.utc).date() + timedelta(days=delta)).isoformat()

class Lab:
    def __init__(self, path=None, seed=True):
        self.dsn = None if path else os.getenv('BIOLAB_DSN')
        self.path = path or ROOT / 'practice.sqlite3'
        with self.transaction():
            for stmt in (ROOT/'schema.sql').read_text().split(';'):
                if stmt.strip():
                    self.sql(stmt)
            if not self.rows('SELECT * FROM devices'):
                for dev in DEVICES:
                    self.sql('INSERT INTO devices VALUES(?,?,?)', dev, day(30), 'Pending')
                    self.event('System',dev,'Initial calibration','',day(30),'Simulated certificate')
                    mean, sd = DEVICES[dev][-2:]
                    for z in ([-0.4,0.9,0.5,-0.8,1.1,-0.2,0.6,0.3] if seed else [0]):
                        self.control('System', dev, round(mean+z*sd,4), 'Practice baseline')
                if seed:
                    for i, dev in enumerate(['HEM-01','UV-01','CF-01','HEM-01','UV-01','HEM-01']):
                        sid = self.register(TECH,dev,'DEMO-'+str(101+i))
                        if i < 4:
                            self.import_run(TECH,self.sample(sid),simulate(dev,sid))
                        if i < 2:
                            self.review(REVIEW,self.sample(sid),'approve','Example review')

    @contextmanager
    def transaction(self):
        with LOCK:
            if self.dsn:
                import psycopg
                from psycopg.rows import dict_row
                self.db = psycopg.connect(self.dsn, row_factory=dict_row)
            else:
                self.db = sqlite3.connect(self.path)
                self.db.row_factory = sqlite3.Row
                self.db.execute('PRAGMA foreign_keys=ON')
                self.db.execute('BEGIN IMMEDIATE')
            try:
                yield
                self.db.commit()
            except Exception:
                self.db.rollback()
                raise
            finally:
                self.db.close()

    def sql(self, query, *args):
        return self.db.execute(query.replace('?', '%s') if self.dsn else query, args)

    def rows(self, query, *args):
        return [dict(row) for row in self.sql(query,*args)]

    def next_id(self, table):
        # Table names here are constants chosen by this module.
        return self.rows(f'SELECT COALESCE(MAX(id),0)+1 AS n FROM {table}')[0]['n']

    def event(self, actor, target, action, old='', new='', reason=''):
        self.sql('INSERT INTO events VALUES(?,?,?,?,?,?,?,?)',self.next_id('events'),now(),
                 actor,target,action,str(old),str(new),reason)

    def sample(self, sid):
        found = self.rows('SELECT * FROM samples WHERE id=?',sid)
        require(found, 'Sample not found.')
        return found[0]

    def instrument(self, dev):
        require(dev in DEVICES, 'Choose a valid instrument.')
        return self.rows('SELECT * FROM devices WHERE code=?',dev)[0]

    def ready(self, dev):
        d = self.instrument(dev)
        require(d['due'] >= day(), 'Calibration overdue. Renew it and run a new control.')
        require(d['qc'] == 'Pass','Instrument on hold. Complete a passing control in Quality.')

    def register(self, actor, dev, label):
        self.instrument(dev)
        require(1 <= len(label) <= 40 and label[0].isalnum(), 'Use a label beginning with a letter or number.')
        require(not self.rows('SELECT id FROM samples WHERE label=?',label), 'Label already registered.')
        n = self.rows('SELECT COUNT(*) AS n FROM samples')[0]['n'] + 1
        sid = f'SMP-{n:05}'
        self.sql('INSERT INTO samples VALUES(?,?,?,?,?,?,?)',sid,label,dev,'Registered',now(),None,0)
        self.event(actor,sid,'Registered','',label,dev)
        return sid

    def change(self, s, stage):
        self.sql('UPDATE samples SET stage=?,approved=?,revision=revision+1 WHERE id=?',
                 stage,now() if stage=='Approved' else None,s['id'])

    def invalidate(self, actor, dev, why):
        for s in self.rows("SELECT * FROM samples WHERE device=? AND stage='Review'",dev):
            self.change(s,'Repeat')
            self.event(actor,s['id'],'Repeat required','Review','Repeat',why)

    def control(self, actor, dev, reading, note):
        d = self.instrument(dev)
        require(d['due'] >= day(), 'Renew the overdue calibration first.')
        if d['qc'] == 'Fail':
            require(len(note)>=5, 'Document the simulated corrective action first.')
        mean, sd = DEVICES[dev][-2:]
        x = number(reading,0,100000)
        z = round((x-mean)/sd,6)
        last = self.rows('SELECT * FROM controls WHERE device=? ORDER BY id DESC LIMIT 1',dev)
        prior = last[0]['z'] if last and d['qc'] not in ('Fail','Pending') else 0
        if abs(z)>3:
            verdict,rule = 'Fail','1-3s'
        elif abs(z)>2 and abs(prior)>2 and prior*z>0:
            verdict,rule = 'Fail','2-2s'
        elif abs(z)>2:
            verdict,rule = 'Warning','1-2s'
        else:
            verdict,rule = 'Pass','Within limits'
        self.sql('INSERT INTO controls VALUES(?,?,?,?,?,?,?,?)',self.next_id('controls'),dev,x,z,
                 verdict,rule,now(),note)
        self.sql('UPDATE devices SET qc=? WHERE code=?',verdict,dev)
        self.event(actor,dev,'Control measured',d['qc'],f'{x} • {verdict} ({rule})',note)
        if verdict=='Fail':
            self.invalidate(actor,dev,dev+' failed QC')
        return verdict

    def calibration(self, actor, dev, expire, reason):
        d = self.instrument(dev)
        require(len(reason)>=5,'Enter a certificate reference or scenario reason.')
        due = day(-1 if expire else 30)
        self.sql("UPDATE devices SET due=?, qc='Pending' WHERE code=?",due,dev)
        self.event(actor,dev,'Simulate expiry' if expire else 'Calibration recorded',d['due'],due,reason)
        self.invalidate(actor,dev,dev+' calibration changed')

    def import_run(self, actor, s, raw):
        dev,sid = s['device'],s['id']
        self.ready(dev)
        run, readings = parse(dev,sid,raw)
        require(not self.rows('SELECT id FROM runs WHERE id=?',run), 'Duplicate run ID. Generate a fresh packet.')
        require(s['stage'] in ('Registered','Repeat'),'Sample already has a result awaiting review.')
        qc = self.rows('SELECT MAX(id) AS n FROM controls WHERE device=?', dev)[0]['n']
        self.sql('INSERT INTO runs VALUES(?,?,?,?,?,?,?)',run,sid,raw,json.dumps(readings),now(),qc,
                 self.instrument(dev)['due'])
        self.change(s,'Review')
        self.event(actor,sid,'Data imported',s['stage'],'Review',run)

    def review(self, actor, s, op, reason):
        require(s['stage']=='Review','Only results awaiting review can be approved or returned.')
        require(len(reason)>=5,'Give a review note of at least five characters.')
        if op=='approve':
            self.ready(s['device'])
        stage = 'Approved' if op=='approve' else 'Repeat'
        self.change(s,stage)
        self.event(actor,s['id'],'Approved' if op=='approve' else 'Returned','Review',stage,reason)

    def execute(self, p):
        """Dispatch typed commands. A rejected command rolls back its data changes."""
        actor,op = p.get('role'),p.get('op')
        require(actor in (TECH,REVIEW),'Choose a role.')
        sid,dev = p.get('id',''),p.get('device','')
        note = str(p.get('note','')).strip()
        require(len(note)<=300,'Note too long.')
        roles = {TECH: ('register','simulate','import','correct','qc'),
                 REVIEW: ('approve','return','renew','expire','report')}
        require(op in roles[actor], 'Switch roles to perform this step.')
        with self.transaction():
            if op=='register':
                return {'id':self.register(actor,dev,p['label'].upper().strip())}
            if op=='qc':
                return {'message':'Control result • '+self.control(actor,dev,p['value'],note)}
            if op in ('expire','renew'):
                self.calibration(actor,dev,op=='expire',note)
                return {'message':'Calibration updated. A new control is required.'}
            s = self.sample(sid)
            if op=='report':
                require(s['stage']=='Approved','Approve this record first.')
                self.event(actor,sid,'Report opened',reason='Training copy')
                return {}
            require(s['stage']!='Approved','Approved results are locked.')
            require(p.get('revision')==s['revision'],'Sample has changed. Refresh before continuing.')
            if op=='simulate':
                return {'raw':simulate(s['device'],sid)}
            if op=='import':
                try:
                    self.import_run(actor,s,p['raw'])
                except (ValueError,RecursionError) as err:
                    # Log a rejected packet without writing any result.
                    self.event(actor,sid,'Import rejected',reason=str(err)[:240])
                    return {'error':str(err)[:240]}
            elif op=='correct':
                require(s['stage']=='Review' and len(note)>=5,'A pending result and correction reason are required.')
                run = self.rows('SELECT * FROM runs WHERE sample=? ORDER BY imported DESC LIMIT 1',sid)[0]
                values = json.loads(run['readings'])
                key = p['field']
                require(key in values,'Unknown field.')
                x = number(p['value'],*FIELDS[s['device']][key][1:])
                require(values[key]!=x,'The value is unchanged.')
                self.event(actor,sid,'Corrected '+key,values[key],x,run['id']+' • '+note)
                values[key]=x
                self.sql('UPDATE runs SET readings=? WHERE id=?',json.dumps(values),run['id'])
                self.change(s,'Review')
            else:
                self.review(actor,s,op,note)
            return {'message':'Record updated'}

    def snapshot(self):
        with self.transaction():
            return dict(devices=self.rows('SELECT * FROM devices ORDER BY code DESC'),
                samples=self.rows('SELECT * FROM samples ORDER BY created DESC'),
                runs=self.rows('SELECT * FROM runs ORDER BY imported DESC'),
                controls=self.rows('SELECT * FROM controls ORDER BY id'),
                events=self.rows('SELECT * FROM events ORDER BY id DESC'),
                today=day(),info=DEVICES,fields=FIELDS,engine='PostgreSQL' if self.dsn else 'SQLite')
