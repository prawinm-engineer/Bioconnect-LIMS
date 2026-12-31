"""Optional separate instrument process. Send only invented training packets."""
import argparse
import json
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from instruments import simulate

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sample',help='e.g. SMP-00006')
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--preview',action='store_true',help='Print a packet without storing it')
    args = parser.parse_args()
    api = f'http://127.0.0.1:{args.port}/api/'
    with urlopen(api+'state',timeout=5) as response:
        records=json.load(response)['samples']
    sample = next((s for s in records if s['id']==args.sample), None)
    if not sample:
        raise SystemExit('No matching sample. Check the accession ID.')
    raw = simulate(sample['device'],sample['id'])
    print(raw)
    if args.preview:
        return
    command = dict(op='import',role='Technician',id=sample['id'],revision=sample['revision'],raw=raw)
    request = Request(api+'command',json.dumps(command).encode(),{'Content-Type':'application/json'})
    with urlopen(request,timeout=5) as response:
        print(json.load(response)['message']+'. Refresh the browser to inspect the run.')

if __name__=='__main__':
    try:
        main()
    except HTTPError as error:
        raise SystemExit(json.load(error)['error'])
    except URLError:
        raise SystemExit('Start BioLab Connect first. Check the port number.')
