"""Lightweight HTTP server for the Ichiban Kuji 3D Simulator."""

from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import threading
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from scraper import (
    fetch_url_bytes,
    ocr_counts_from_image_bytes,
    parse_pool_from_text,
    scrape_counts_from_url,
    scrape_dual_pool,
    scrape_pool_from_url,
)

ROOT_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = ROOT_DIR / "public"

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")


class KujiHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs) -> None:
        super().__init__(*args, directory=str(PUBLIC_DIR), **kwargs)

    def log_message(self, format: str, *args) -> None:
        # Keep console output clean and readable
        print(f"[server] {self.address_string()} - {format % args}")

    def _send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self, max_bytes: int = 12 * 1024 * 1024) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > max_bytes:
            raise ValueError("Invalid request body length")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json(HTTPStatus.OK, {"ok": True})
            return

        if parsed.path == "/api/proxy-image":
            qs = urllib.parse.parse_qs(parsed.query)
            img_url = (qs.get("url") or [""])[0].strip()
            if not img_url:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Missing url parameter"})
                return
            try:
                raw, content_type, _ = fetch_url_bytes(img_url, timeout=15)
                if not content_type.lower().startswith("image/"):
                    content_type = "image/jpeg"
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", content_type.split(";")[0].strip())
                self.send_header("Content-Length", str(len(raw)))
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Cache-Control", "public, max-age=3600")
                self.end_headers()
                self.wfile.write(raw)
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_GATEWAY, {"error": f"Image proxy failed: {exc}"})
            return

        if parsed.path == "/":
            self.path = "/index.html"
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/fetch-pool":
            try:
                data = self._read_json_body()
                url = str(data.get("url") or "").strip()
                if not url:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"error": "請輸入有效的卡池網址"})
                    return
                result = scrape_pool_from_url(url)
                self._send_json(HTTPStatus.OK, {"ok": True, "pool": result})
            except urllib.error.HTTPError as exc:
                self._send_json(
                    HTTPStatus.BAD_GATEWAY,
                    {"ok": False, "error": f"目標網頁回應 HTTP {exc.code}：{exc.reason}"},
                )
            except urllib.error.URLError as exc:
                self._send_json(
                    HTTPStatus.BAD_GATEWAY,
                    {"ok": False, "error": f"無法連線至目標網址：{exc.reason}"},
                )
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if parsed.path == "/api/fetch-pool-dual":
            try:
                data = self._read_json_body()
                content_url = str(data.get("contentUrl") or "").strip()
                counts_url = str(data.get("countsUrl") or "").strip()
                if not content_url:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "請輸入獎品內容網址（網址 1）"})
                    return
                if not counts_url:
                    result = scrape_pool_from_url(content_url)
                else:
                    result = scrape_dual_pool(content_url, counts_url)
                self._send_json(HTTPStatus.OK, {"ok": True, "pool": result})
            except urllib.error.HTTPError as exc:
                self._send_json(
                    HTTPStatus.BAD_GATEWAY,
                    {"ok": False, "error": f"目標網頁回應 HTTP {exc.code}：{exc.reason}"},
                )
            except urllib.error.URLError as exc:
                self._send_json(
                    HTTPStatus.BAD_GATEWAY,
                    {"ok": False, "error": f"無法連線至目標網址：{exc.reason}"},
                )
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if parsed.path == "/api/parse-text":
            try:
                data = self._read_json_body()
                raw_text = str(data.get("text") or "")
                title = str(data.get("title") or "文字匯入卡池")
                result = parse_pool_from_text(raw_text, title=title)
                self._send_json(HTTPStatus.OK, {"ok": True, "pool": result})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if parsed.path == "/api/sync-counts-url":
            try:
                data = self._read_json_body()
                url = str(data.get("url") or "").strip()
                if not url:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "請輸入包含實際籤數的網址"})
                    return
                result = scrape_counts_from_url(url)
                self._send_json(HTTPStatus.OK, {"ok": True, **result})
            except urllib.error.HTTPError as exc:
                self._send_json(
                    HTTPStatus.BAD_GATEWAY,
                    {"ok": False, "error": f"目標網頁回應 HTTP {exc.code}：{exc.reason}"},
                )
            except urllib.error.URLError as exc:
                self._send_json(
                    HTTPStatus.BAD_GATEWAY,
                    {"ok": False, "error": f"無法連線至目標網址：{exc.reason}"},
                )
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if parsed.path == "/api/ocr-counts":
            try:
                data = self._read_json_body()
                b64 = str(data.get("imageBase64") or "").strip()
                if not b64:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "請提供圖片資料"})
                    return
                suffix = ".png"
                if b64.startswith("data:"):
                    header, _, b64_payload = b64.partition(",")
                    if "jpeg" in header or "jpg" in header:
                        suffix = ".jpg"
                    elif "webp" in header:
                        suffix = ".webp"
                    b64 = b64_payload
                img_bytes = base64.b64decode(b64)
                result = ocr_counts_from_image_bytes(img_bytes, suffix=suffix)
                self._send_json(HTTPStatus.OK, {"ok": True, **result})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"圖片辨識失敗：{exc}"})
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})


def _is_our_server_running(port: int) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1.5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return bool(data.get("ok"))
    except Exception:
        return False


def main() -> None:
    default_host = os.environ.get("HOST") or ("0.0.0.0" if "PORT" in os.environ else "127.0.0.1")
    parser = argparse.ArgumentParser(description="Ichiban Kuji 3D Simulator Server")
    parser.add_argument("--host", default=default_host)
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8080")))
    parser.add_argument("--open-browser", action="store_true")
    args = parser.parse_args()

    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    server = None
    bound_port = args.port
    for candidate_port in range(args.port, args.port + 11):
        try:
            server = ThreadingHTTPServer((args.host, candidate_port), KujiHandler)
            bound_port = candidate_port
            break
        except OSError:
            if candidate_port == args.port and _is_our_server_running(candidate_port):
                url = f"http://127.0.0.1:{candidate_port}"
                print(f"Ichiban Kuji 3D Simulator is already running at {url}")
                if args.open_browser:
                    webbrowser.open(url)
                return

    if server is None:
        raise RuntimeError(f"Could not bind any port in range {args.port}-{args.port + 10}")

    url = f"http://{'127.0.0.1' if args.host == '0.0.0.0' else args.host}:{bound_port}"
    print(f"Ichiban Kuji 3D Simulator running at {url}", flush=True)
    if args.open_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
