import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

FRAMEWORK_SCRIPTS = Path("/qa-framework/scripts")
sys.path.insert(0, str(FRAMEWORK_SCRIPTS))

from analyze_playwright import analyze, markdown

HOST = "0.0.0.0"
PORT = 8000
MAX_BODY_SIZE = 10 * 1024 * 1024


class QAHandler(BaseHTTPRequestHandler):

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self.send_json(200, {
                "status": "healthy",
                "service": "qa-analysis-service"
            })
        else:
            self.send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/analyze":
            self.send_json(404, {"error": "Not found"})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))

            if content_length <= 0 or content_length > MAX_BODY_SIZE:
                self.send_json(413, {"error": "Invalid request body size"})
                return

            payload = json.loads(self.rfile.read(content_length))

            if not isinstance(payload, dict):
                self.send_json(400, {"error": "JSON object required"})
                return

            report = payload.get("report")

            if not isinstance(report, dict):
                self.send_json(400, {"error": "A report JSON object is required"})
                return

            ai_enabled = payload.get("ai_explanations", False)
            max_ai = payload.get("max_ai_explanations", 5)

            if not isinstance(ai_enabled, bool):
                self.send_json(400, {"error": "ai_explanations must be boolean"})
                return

            if isinstance(max_ai, bool) or not isinstance(max_ai, int) or not 0 <= max_ai <= 5:
                self.send_json(400, {
                    "error": "max_ai_explanations must be between 0 and 5"
                })
                return

            summary = analyze(
                report,
                ai_explanations=ai_enabled,
                max_ai_explanations=max_ai
            )

            self.send_json(200, {
                "status": "success",
                "summary": summary,
                "markdown": markdown(summary)
            })

        except json.JSONDecodeError:
            self.send_json(400, {"error": "Invalid JSON"})
        except Exception:
            self.send_json(500, {"error": "QA analysis failed"})


if __name__ == "__main__":
    print(f"QA Analysis Service listening on {HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), QAHandler).serve_forever()
