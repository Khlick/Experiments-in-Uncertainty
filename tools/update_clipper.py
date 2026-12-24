"""Refresh the static book snapshot using serial Horizons API requests. Python 3.10+."""
import json
import math
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API = 'https://ssd.jpl.nasa.gov/api/horizons.api'
DEST = Path(__file__).resolve().parents[1] / 'src/data/clipper.json'
START = datetime(2024, 10, 14, 16, 14, tzinfo=timezone.utc)
STEP = 21600
TARGETS = {'clipper': -159, 'earth': 399, 'moon': 301, 'mars': 499, 'jupiter': 599, 'europa': 502}


def fetch(**params):
    url = API + '?' + urlencode(dict(format='text', **params))
    request = Request(url, headers={'User-Agent': 'Experiments-in-Uncertainty/1.0 (+https://github.com/Khlick/Experiments-in-Uncertainty/issues)'})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=100) as response:
                text = response.read().decode()
                if not text.startswith('API VERSION: 1.2\n'):
                    raise ValueError('Review the Horizons API version before updating.')
                return text
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


def snapshot():
    now = datetime.now(timezone.utc)
    report = fetch(COMMAND=-159, MAKE_EPHEM='NO')
    match = re.search(r'tracking data through\s+(\d{4}-[A-Za-z]{3}-\d{2})', report)
    if not match:
        raise ValueError('Review changed Horizons tracking metadata before updating.')
    through = datetime.strptime(match[1], '%Y-%b-%d').date().isoformat()
    end = datetime(2030, 7, 15, tzinfo=timezone.utc)
    result = dict(start=START.isoformat(), step=STEP, tracking=through,
                  retrieved=now.date().isoformat(), targets=TARGETS)
    for name, code in TARGETS.items():
        print('Reading', name, flush=True)
        raw = fetch(COMMAND=code, CENTER='500@10', EPHEM_TYPE='VECTORS',
                    VEC_TABLE=2, CSV_FORMAT='YES', TIME_TYPE='UT', OUT_UNITS='KM-S',
                    REF_PLANE='ECLIPTIC', VEC_CORR='NONE', START_TIME="'2024-10-14 16:14'",
                    STOP_TIME=end.date().isoformat(), STEP_SIZE='6h')
        if '$$EOE' not in raw or 'Ecliptic of J2000.0' not in raw or 'KM-S' not in raw:
            raise ValueError(raw[-500:])
        rows = []
        for i, line in enumerate(raw.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()):
            fields = line.split(',')
            epoch = START.timestamp() + i * STEP
            if abs((float(fields[0])-2440587.5)*86400-epoch) > .5:
                raise ValueError('Unexpected epoch spacing')
            state = list(map(float, fields[2:8]))
            if len(state)!=6 or not all(map(math.isfinite,state)):
                raise ValueError('Invalid state')
            rows.append([round(v) for v in state[:3]] +
                        ([round(v,6) for v in state[3:]] if name=='clipper' else []))
        if len(rows) != (datetime.combine(end.date(),datetime.min.time(),timezone.utc)-START).total_seconds()//STEP+1:
            raise ValueError('Incomplete coverage')
        result[name] = rows
    return result


if __name__ == '__main__':
    data = snapshot()
    if DEST.exists() and data['tracking'] < json.loads(DEST.read_text())['tracking']:
        raise ValueError('Tracking cutoff moved backwards')
    staging = DEST.with_suffix('.tmp')
    staging.write_text(json.dumps(data, separators=(',',':'))+'\n')
    staging.replace(DEST)
    print('Tracking through', data['tracking'], len(data['clipper']), 'epochs')
