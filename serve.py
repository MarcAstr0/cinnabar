"""Serves this folder on this computer only. Browsers will not run the game from a plain file, it needs an address."""
import functools, http.server, pathlib
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', 8971), functools.partial(H, directory=str(pathlib.Path(__file__).resolve().parent))).serve_forever()
