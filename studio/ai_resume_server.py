#!/usr/bin/env python3
"""Zero-dependency local/Codespaces proxy bridging studio.html to GitHub Models API."""

from __future__ import annotations

import json
import os
import subprocess
import urllib.error
import urllib.request
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

GITHUB_MODELS_URL = "https://models.github.ai/inference/chat/completions"
ALLOWED_ORIGINS = {
    "https://mahamudul03.github.io",
    "http://127.0.0.1:8787",
    "http://localhost:8787",
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "http://127.0.0.1:5500",
    "http://localhost:5500",
}


def resolve_github_token() -> str:
    env_token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if env_token:
        return env_token.strip()
    for exe in ("gh", r"C:\Program Files\GitHub CLI\gh.exe"):
        try:
            tok = subprocess.check_output([exe, "auth", "token"], text=True, timeout=5).strip()
            if tok:
                return tok
        except Exception:
            continue
    return ""


class StudioBridgeHandler(BaseHTTPRequestHandler):
    def _cors_origin(self) -> str:
        origin = (self.headers.get("Origin") or "").rstrip("/")
        if origin in ALLOWED_ORIGINS or origin.startswith("http://127.0.0.1:") or origin.startswith("http://localhost:"):
            return origin
        return "https://mahamudul03.github.io"

    def _send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", self._cors_origin())
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-GitHub-Token")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self._send_json(HTTPStatus.OK, {"ok": True})

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._send_json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "has_token": bool(resolve_github_token()),
                    "endpoint": GITHUB_MODELS_URL,
                },
            )
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/api/chat":
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Unknown route"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        body_raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            body = json.loads(body_raw.decode("utf-8"))
        except ValueError:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON"})
            return

        token = (self.headers.get("X-GitHub-Token") or "").strip() or resolve_github_token()
        if not token:
            self._send_json(
                HTTPStatus.UNAUTHORIZED,
                {"error": "No GitHub token found. Run `gh auth login` or set GITHUB_TOKEN."},
            )
            return

        upstream_payload = {
            "model": body.get("model", "openai/gpt-4o-mini"),
            "messages": body.get("messages", []),
            "temperature": float(body.get("temperature", 0.35)),
            "max_tokens": int(body.get("max_tokens", 1400)),
        }
        req = urllib.request.Request(
            GITHUB_MODELS_URL,
            data=json.dumps(upstream_payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                resp_data = json.loads(resp.read().decode("utf-8"))
                self._send_json(HTTPStatus.OK, resp_data)
        except urllib.error.HTTPError as err:
            err_body = err.read().decode("utf-8", errors="ignore")
            self._send_json(err.code, {"error": f"GitHub Models error: {err_body}"})
        except Exception as exc:
            self._send_json(HTTPStatus.BAD_GATEWAY, {"error": str(exc)})


def main() -> None:
    port = int(os.environ.get("PORT", "8787"))
    server = ThreadingHTTPServer(("127.0.0.1", port), StudioBridgeHandler)
    print(f"Resume Studio GitHub Models bridge listening on http://127.0.0.1:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
