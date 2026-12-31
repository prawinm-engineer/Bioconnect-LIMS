"""Start the offline teaching server on this computer only."""
import argparse
import json
import threading
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from lab import Lab, ROOT

class Handler(BaseHTTPRequestHandler):
    def send(self, data, code=200, kind='application/json'):
        if kind == 'application/json':
            data=json.dumps(data,allow_nan=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',kind+'; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)

    def local(self):
        port=self.server.server_port
        allowed=[f'{host}:{port}' for host in ('localhost','127.0.0.1')]
        origin=self.headers.get('Origin')
        return self.headers.get('Host') in allowed and (not origin or origin in ['http://'+a for a in allowed])

    def do_GET(self):
        if not self.local():
            return self.send({},403)
        if self.path=='/guide':
            return self.send((ROOT/'GUIDE.md').read_bytes(),kind='text/plain')
        if self.path=='/api/state':
            return self.send(self.server.lab.snapshot())
        files={'/':('index.html','text/html'),'/lab.css':('lab.css','text/css'),'/lab.js':('lab.js','text/javascript')}
        if self.path not in files:
            return self.send({},404)
        name,kind=files[self.path]
        self.send((ROOT/'web'/name).read_bytes(),kind=kind)

    def do_POST(self):
        if not self.local() or self.path!='/api/command' or self.headers.get_content_type()!='application/json':
            return self.send({},403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=64000:
                raise ValueError('Invalid request size.')
            result=self.server.lab.execute(json.loads(self.rfile.read(size)))
            self.send(result,422 if 'error' in result else 200)
        except ValueError as e:
            self.send({'error':str(e)},422)
        except (KeyError,TypeError,AttributeError,RecursionError,OverflowError):
            self.send({'error':'Malformed command. Check the input fields.'},400)
        except Exception:
            traceback.print_exc()
            self.send({'error':'Local database error. Check the terminal.'},500)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--no-browser',action='store_true')
    parser.add_argument('--empty',action='store_true',help='Skip example samples on first launch')
    args=parser.parse_args()
    lab=Lab(seed=not args.empty)
    with HTTPServer(('127.0.0.1',args.port),Handler) as server:
        server.lab=lab
        url=f'http://127.0.0.1:{server.server_port}'
        print('BioLab Connect | '+url+' | Keep this window open. Stop with Ctrl+C.',flush=True)
        if not args.no_browser:
            threading.Timer(0.5,webbrowser.open,args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('Practice session saved.')
