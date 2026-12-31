import json
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

HOST = "0.0.0.0"
PORT = 8001
DB_PATH = Path("/data/qa_history.db")
DASHBOARD_PATH = Path(__file__).with_name("dashboard.html")
MAX_BODY_SIZE = 5 * 1024 * 1024


def initialize_database():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(DB_PATH) as connection:
        connection.execute("PRAGMA foreign_keys = ON")

        connection.execute("""
            CREATE TABLE IF NOT EXISTS qa_runs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                workflow TEXT NOT NULL,
                overall_status TEXT NOT NULL,
                total_tests INTEGER NOT NULL,
                passed INTEGER NOT NULL,
                failed INTEGER NOT NULL,
                flaky INTEGER NOT NULL,
                skipped INTEGER NOT NULL,
                failure_categories TEXT NOT NULL,
                analysis_status TEXT NOT NULL
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS processed_github_runs (
                github_run_id TEXT PRIMARY KEY,
                qa_run_id INTEGER NOT NULL,
                processed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (qa_run_id)
                    REFERENCES qa_runs(id)
                    ON DELETE CASCADE
            )
        """)


class QAHistoryHandler(BaseHTTPRequestHandler):

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_html(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path

        if path in ("/dashboard", "/dashboard/"):
            try:
                body = DASHBOARD_PATH.read_bytes()
                self.send_html(200, body)
            except FileNotFoundError:
                self.send_json(500, {"error": "Dashboard file not found"})
            return

        if path == "/health":
            self.send_json(200, {
                "status": "healthy",
                "service": "qa-history-service"
            })
            return

        if path == "/trends":
            with sqlite3.connect(DB_PATH) as connection:
                rows = connection.execute("""
                    SELECT
                        DATE(recorded_at) AS run_date,
                        COUNT(*) AS total_runs,
                        SUM(total_tests) AS total_tests,
                        SUM(passed) AS passed,
                        SUM(failed) AS failed,
                        SUM(flaky) AS flaky,
                        SUM(skipped) AS skipped
                    FROM qa_runs
                    GROUP BY DATE(recorded_at)
                    ORDER BY run_date ASC
                """).fetchall()

            trends = []

            for row in rows:
                run_date, total_runs, total_tests, passed, failed, flaky, skipped = row
                pass_rate = round((passed / total_tests) * 100, 2) if total_tests else 0

                trends.append({
                    "date": run_date,
                    "total_runs": total_runs,
                    "total_tests": total_tests,
                    "passed": passed,
                    "failed": failed,
                    "flaky": flaky,
                    "skipped": skipped,
                    "pass_rate_percent": pass_rate
                })

            self.send_json(200, {
                "count": len(trends),
                "trends": trends
            })
            return

        if path == "/summary":
            with sqlite3.connect(DB_PATH) as connection:
                row = connection.execute("""
                    SELECT
                        COUNT(*),
                        COALESCE(SUM(total_tests), 0),
                        COALESCE(SUM(passed), 0),
                        COALESCE(SUM(failed), 0),
                        COALESCE(SUM(flaky), 0),
                        COALESCE(SUM(skipped), 0),
                        COALESCE(SUM(CASE WHEN overall_status = 'PASS' THEN 1 ELSE 0 END), 0),
                        COALESCE(SUM(CASE WHEN overall_status = 'FAIL' THEN 1 ELSE 0 END), 0)
                    FROM qa_runs
                """).fetchone()

            total_runs, total_tests, passed, failed, flaky, skipped, pass_runs, fail_runs = row
            pass_rate = round((pass_runs / total_runs) * 100, 2) if total_runs else 0

            self.send_json(200, {
                "total_runs": total_runs,
                "total_tests": total_tests,
                "passed": passed,
                "failed": failed,
                "flaky": flaky,
                "skipped": skipped,
                "pass_runs": pass_runs,
                "fail_runs": fail_runs,
                "pass_rate_percent": pass_rate
            })
            return

        if path == "/processed-runs":
            with sqlite3.connect(DB_PATH) as connection:
                rows = connection.execute("""
                    SELECT github_run_id
                    FROM processed_github_runs
                    ORDER BY processed_at ASC
                """).fetchall()

            run_ids = [row[0] for row in rows]

            self.send_json(200, {
                "count": len(run_ids),
                "githubRunIds": run_ids
            })
            return

        if path == "/history":
            with sqlite3.connect(DB_PATH) as connection:
                connection.row_factory = sqlite3.Row
                rows = connection.execute("""
                    SELECT * FROM qa_runs
                    ORDER BY id DESC
                    LIMIT 100
                """).fetchall()

            self.send_json(200, {
                "count": len(rows),
                "runs": [dict(row) for row in rows]
            })
            return

        self.send_json(404, {"error": "Not found"})

    def do_POST(self):
        if urlparse(self.path).path != "/runs":
            self.send_json(404, {"error": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))

            if length <= 0 or length > MAX_BODY_SIZE:
                self.send_json(413, {"error": "Invalid request body size"})
                return

            payload = json.loads(self.rfile.read(length))

            if not isinstance(payload, dict):
                self.send_json(400, {"error": "JSON object required"})
                return

            totals = payload.get("totals")

            if not isinstance(totals, dict):
                self.send_json(400, {"error": "totals object required"})
                return

            def count_value(name):
                value = totals.get(name, 0)
                if isinstance(value, bool) or not isinstance(value, int) or value < 0:
                    raise ValueError(f"Invalid {name} count")
                return value

            total = payload.get("totalTests")
            if isinstance(total, bool) or not isinstance(total, int) or total < 0:
                raise ValueError("Invalid totalTests")

            status = payload.get("overallStatus")
            if status not in ("PASS", "FAIL"):
                raise ValueError("overallStatus must be PASS or FAIL")

            workflow = payload.get("workflow", "Saleor QA CI Monitor")
            analysis_status = payload.get("analysisStatus", "UNKNOWN")
            categories = payload.get("failureCategories", {})

            if not isinstance(workflow, str) or not workflow.strip():
                raise ValueError("Invalid workflow")

            if not isinstance(analysis_status, str):
                raise ValueError("Invalid analysisStatus")

            if not isinstance(categories, dict):
                raise ValueError("failureCategories must be an object")

            raw_run_ids = payload.get("githubRunIds", [])

            if not isinstance(raw_run_ids, list):
                raise ValueError("githubRunIds must be an array")

            if len(raw_run_ids) > 100:
                raise ValueError("A maximum of 100 GitHub run IDs is allowed")

            github_run_ids = []

            for value in raw_run_ids:
                if isinstance(value, bool):
                    raise ValueError("Invalid GitHub run ID")

                if isinstance(value, int):
                    run_id = str(value)
                elif isinstance(value, str) and value.isdigit():
                    run_id = value
                else:
                    raise ValueError("GitHub run IDs must be positive integers")

                if int(run_id) <= 0:
                    raise ValueError("GitHub run IDs must be positive integers")

                github_run_ids.append(run_id)

            if len(github_run_ids) != len(set(github_run_ids)):
                raise ValueError("Duplicate GitHub run IDs in request")

            passed = count_value("passed")
            failed = count_value("failed")
            flaky = count_value("flaky")
            skipped = count_value("skipped")

            with sqlite3.connect(DB_PATH) as connection:
                connection.execute("PRAGMA foreign_keys = ON")
                connection.execute("BEGIN IMMEDIATE")

                if github_run_ids:
                    placeholders = ",".join("?" for _ in github_run_ids)

                    existing = connection.execute(
                        f"""
                        SELECT github_run_id
                        FROM processed_github_runs
                        WHERE github_run_id IN ({placeholders})
                        """,
                        github_run_ids
                    ).fetchall()

                    if existing:
                        connection.rollback()
                        self.send_json(409, {
                            "status": "duplicate",
                            "message": "One or more GitHub runs have already been processed",
                            "duplicateGithubRunIds": [row[0] for row in existing]
                        })
                        return

                cursor = connection.execute("""
                    INSERT INTO qa_runs (
                        workflow, overall_status, total_tests,
                        passed, failed, flaky, skipped,
                        failure_categories, analysis_status
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    workflow,
                    status,
                    total,
                    passed,
                    failed,
                    flaky,
                    skipped,
                    json.dumps(categories),
                    analysis_status
                ))

                qa_run_id = cursor.lastrowid

                for github_run_id in github_run_ids:
                    connection.execute("""
                        INSERT INTO processed_github_runs (
                            github_run_id, qa_run_id
                        )
                        VALUES (?, ?)
                    """, (github_run_id, qa_run_id))

            self.send_json(201, {
                "status": "success",
                "message": "QA run stored",
                "id": qa_run_id,
                "githubRunIds": github_run_ids,
                "processedGithubRunCount": len(github_run_ids)
            })

        except (json.JSONDecodeError, ValueError) as error:
            self.send_json(400, {"error": str(error)})
        except sqlite3.IntegrityError:
            self.send_json(409, {
                "status": "duplicate",
                "error": "A GitHub run ID was already registered"
            })
        except Exception:
            self.send_json(500, {"error": "Unable to store QA run"})

if __name__ == "__main__":
    initialize_database()
    print(f"QA History Service listening on {HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), QAHistoryHandler).serve_forever()