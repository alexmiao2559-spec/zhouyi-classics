from __future__ import annotations

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer
import webbrowser


HOST = "127.0.0.1"
PORT = 4173
APP_DIR = Path(__file__).resolve().parent / "app"


def main() -> None:
    parser = argparse.ArgumentParser(description="运行本地古籍占筮网页")
    parser.add_argument("--port", type=int, default=PORT)
    parser.add_argument("--no-browser", action="store_true", help="只启动本地服务")
    args = parser.parse_args()
    if not (APP_DIR / "index.html").is_file():
        raise SystemExit("app/index.html is missing")

    handler = partial(SimpleHTTPRequestHandler, directory=str(APP_DIR))
    server = ThreadingHTTPServer((HOST, args.port), handler)
    url = f"http://{HOST}:{server.server_port}/"
    print(f"Local app: {url}", flush=True)
    print("Close this window or press Ctrl+C to stop it.")
    if not args.no_browser:
        Timer(0.5, webbrowser.open, args=(url,)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
