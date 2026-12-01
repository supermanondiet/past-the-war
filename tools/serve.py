"""Local preview server with caching disabled:  python tools/serve.py [port] [--lan]

--lan listens on every network interface so a phone on the same Wi-Fi can open the site;
it prints the address to type into the phone. Without it, only this computer can connect.
"""
import http.server, socketserver, sys, os, functools, socket

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
LAN = "--lan" in sys.argv
PORT = int(args[0]) if args else 8765


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, *a):
        pass


def lan_ip():
    # the address this machine uses to reach the router; no packet is actually sent
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.168.0.1", 9))
            return s.getsockname()[0]
        except OSError:
            return None


socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(("0.0.0.0" if LAN else "127.0.0.1", PORT),
                                     functools.partial(NoCache, directory=ROOT)) as httpd:
    print(f"Serving {ROOT} at http://127.0.0.1:{PORT}", flush=True)
    if LAN:
        ip = lan_ip()
        print(f"On a phone on the same Wi-Fi: http://{ip or '<this computer IP>'}:{PORT}", flush=True)
    httpd.serve_forever()
