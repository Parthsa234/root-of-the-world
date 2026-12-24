"""Opens the site on your own computer. Run:  python3 serve.py"""
import http.server, functools, os, threading, webbrowser
H = http.server.SimpleHTTPRequestHandler
H.extensions_map.update({'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8'})
here = os.path.dirname(os.path.abspath(__file__))
for port in range(8123, 8143):
    try:
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=here)); break
    except OSError:
        continue
url = f'http://localhost:{port}/'
print('Roof of the World is open at', url, '\nClose this window to stop it.')
threading.Timer(.6, lambda: webbrowser.open(url)).start()
srv.serve_forever()
