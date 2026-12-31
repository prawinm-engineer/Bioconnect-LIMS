"""Virtual exports and parsers. Every value here is invented for this exercise."""
import csv
import io
import json
import math
import random
import re
import uuid

# Test name, material, file format, QC metric, assigned mean and standard deviation
DEVICES = {
    'HEM-01': ('Haematology analyser', 'CBC panel', 'Whole blood', 'Pipe text', 'Hb', 14, 0.2),
    'UV-01': ('Spectrophotometer', 'Absorbance', 'Demo solution', 'CSV', 'Absorbance', 0.5, 0.01),
    'CF-01': ('Centrifuge', 'Run record', 'Demo tube', 'JSON', 'Speed', 3000, 30)
}
# Bounds are synthetic input checks, never clinical reference intervals.
FIELDS = {
    'HEM-01': {'Hb': ('g/dL', 0, 40), 'WBC': ('10^9/L', 0, 500),
               'RBC': ('10^12/L', 0, 20), 'Platelets': ('10^9/L', 0, 3000)},
    'UV-01': {'Wavelength': ('nm', 190, 1100), 'Absorbance': ('AU', 0, 4)},
    'CF-01': {'Speed': ('rpm', 1, 20000), 'Duration': ('s', 1, 7200),
              'Temperature': ('°C', -20, 60)}
}

def require(condition, message):
    if not condition:
        raise ValueError(message)

def number(value, low, high):
    require(type(value) in (str, int, float), 'A numeric reading is required.')
    try:
        x = float(value)
    except (ValueError, OverflowError):
        raise ValueError('Cannot parse numeric reading.')
    require(math.isfinite(x) and low <= x <= high, f'Expected a finite value between {low} and {high}.')
    return x

def simulate(device, sample):
    run = 'R-' + uuid.uuid4().hex[:10].upper()
    if device == 'HEM-01':
        return (f'H|{device}|{sample}|{run}\nHb|{random.randint(120,159)}|g/L\n'
                f'WBC|{random.randint(45,95)/10}|10^9/L\nRBC|{random.randint(40,55)/10}|10^12/L\n'
                f'Platelets|{random.randint(185,325)}|10^9/L\nEND')
    if device == 'UV-01':
        return ('device,sample,run,wavelength_nm,absorbance_au\n'
                f'{device},{sample},{run},540,{random.randint(350,720)/1000}')
    return json.dumps(dict(device=device, sample=sample, run=run,
                           rpm=random.randint(2980,3020), seconds=300, temp_c=21), indent=2)

def parse(device, sample, raw):
    """Return a run ID and normalized readings. Reject the whole packet on any error."""
    require(isinstance(raw, str) and 0 < len(raw) <= 10000, 'Expected up to 10,000 characters.')
    schema = FIELDS[device]
    if device == 'HEM-01':
        lines = raw.strip().splitlines()
        require(len(lines) == 6 and lines[-1] == 'END', 'Expected a header, four readings and END.')
        header = lines[0].split('|')
        require(len(header) == 4 and header[0] == 'H', 'Invalid H header.')
        dev, sid, run = header[1:]
        vals = {}
        for line in lines[1:-1]:
            parts = line.split('|')
            require(len(parts) == 3, 'Use name|value|unit for each reading.')
            name, value, unit = parts
            require(name in schema and name not in vals, 'Unknown or repeated CBC parameter.')
            if name == 'Hb' and unit == 'g/L':
                value = round(number(value, 0, 400) / 10, 8)
            else:
                require(unit == schema[name][0], f'Unexpected unit for {name}.')
            vals[name] = value
    elif device == 'UV-01':
        try:
            rows = list(csv.reader(io.StringIO(raw.strip()), strict=True))
        except csv.Error:
            raise ValueError('Invalid CSV quoting.')
        require(len(rows) == 2 and rows[0] == ['device','sample','run','wavelength_nm','absorbance_au']
                and len(rows[1]) == 5, 'Expected the original CSV header and one complete row.')
        dev, sid, run, wavelength, absorbance = rows[1]
        vals = dict(Wavelength=wavelength, Absorbance=absorbance)
    else:
        def unique(pairs):
            require(len(dict(pairs)) == len(pairs), 'Duplicate JSON key.')
            return dict(pairs)
        data = json.loads(raw, object_pairs_hook=unique)
        require(isinstance(data, dict) and set(data) == {'device','sample','run','rpm','seconds','temp_c'},
                'Expected device, sample, run, rpm, seconds and temp_c.')
        dev, sid, run = data['device'], data['sample'], data['run']
        vals = dict(Speed=data['rpm'], Duration=data['seconds'], Temperature=data['temp_c'])
    require(dev == device, 'Device does not match the assigned instrument.')
    require(sid == sample, 'Sample ID mismatch. Check the packet header.')
    require(isinstance(run,str) and re.fullmatch('[A-Z0-9-]{3,40}',run), 'Invalid run ID.')
    return run, {k: number(vals[k], *schema[k][1:]) for k in schema}
