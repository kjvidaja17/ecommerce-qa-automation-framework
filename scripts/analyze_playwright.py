import argparse
import json
from collections import Counter
from pathlib import Path

try:
    from .failure_classifier import classify_failure
    from .ai_failure_explainer import explain_failure
except ImportError:
    from failure_classifier import classify_failure
    from ai_failure_explainer import explain_failure


def collect_tests(suites):
    for suite in suites:
        for spec in suite.get("specs", []):
            for test in spec.get("tests", []):
                yield {
                    "title": spec.get("title", "Untitled test"),
                    "file": spec.get("file", suite.get("file", "")),
                    "project": test.get("projectName", "unknown"),
                    "status": test.get("status", "unknown"),
                    "results": test.get("results", []),
                }
        yield from collect_tests(suite.get("suites", []))


def classify(test):
    status = test["status"].lower()

    if status == "flaky":
        return "flaky"
    if status == "skipped":
        return "skipped"
    if status in ("unexpected", "failed"):
        return "failed"
    if status in ("expected", "passed"):
        return "passed"

    results = test["results"]
    if any(r.get("status") in ("failed", "timedOut", "interrupted") for r in results):
        return "failed"
    if results and all(r.get("status") == "skipped" for r in results):
        return "skipped"
    if any(r.get("status") == "passed" for r in results):
        return "passed"
    return "unknown"


def analyze(report, ai_explanations=False, max_ai_explanations=5, explainer=None):
    tests = list(collect_tests(report.get("suites", [])))
    counts = Counter(classify(test) for test in tests)
    projects = {}

    for test in tests:
        project = test["project"]
        projects.setdefault(project, Counter())[classify(test)] += 1

    failures = []
    failure_categories = Counter()

    for test in tests:
        if classify(test) != "failed":
            continue

        messages = []
        for result in test["results"]:
            for error in result.get("errors", []):
                message = error.get("message")
                if message:
                    messages.append(message.strip())

        diagnosis = classify_failure(messages)
        failure_categories[diagnosis["category"]] += 1

        failures.append({
            "project": test["project"],
            "title": test["title"],
            "file": test["file"],
            "errors": messages,
            "failure_category": diagnosis["category"],
            "confidence": diagnosis["confidence"],
            "evidence": diagnosis["evidence"],
        })

    summary = {
        "total": len(tests),
        "counts": counts,
        "projects": projects,
        "failures": failures,
        "failure_categories": failure_categories,
        "root_errors": report.get("errors", []),
    }

    if ai_explanations:
        explain = explainer or explain_failure

        for index, failure in enumerate(failures):
            if index >= max_ai_explanations:
                failure["ai_explanation"] = {
                    "status": "skipped",
                    "reason": "Maximum AI explanation limit reached.",
                    "explanation": "",
                }
                continue

            try:
                failure["ai_explanation"] = explain(failure)
            except Exception:
                failure["ai_explanation"] = {
                    "status": "error",
                    "reason": "AI explanation failed unexpectedly.",
                    "explanation": "",
                }

    return summary


def markdown(summary):
    counts = summary["counts"]
    lines = [
        "# Playwright Test Analysis",
        "",
        f"**Total tests:** {summary['total']}",
        "",
        "| Result | Count |",
        "|---|---:|",
    ]

    for status in ("passed", "failed", "flaky", "skipped", "unknown"):
        lines.append(f"| {status.title()} | {counts[status]} |")

    lines.extend([
        "",
        "## Results by project",
        "",
        "| Project | Passed | Failed | Flaky | Skipped |",
        "|---|---:|---:|---:|---:|",
    ])

    for project, values in sorted(summary["projects"].items()):
        lines.append(
            f"| {project} | {values['passed']} | {values['failed']} "
            f"| {values['flaky']} | {values['skipped']} |"
        )

    lines.extend([
        "",
        "## Failure categories",
        "",
        "| Category | Count |",
        "|---|---:|",
    ])

    if summary["failure_categories"]:
        for category, count in sorted(summary["failure_categories"].items()):
            lines.append(f"| {category.title()} | {count} |")
    else:
        lines.append("| None | 0 |")

    lines.extend(["", "## Failed tests", ""])

    if not summary["failures"]:
        lines.append("No failed tests.")
    else:
        for failure in summary["failures"]:
            lines.append(
                f"### {failure['title']} ({failure['project']})"
            )
            lines.append(f"File: `{failure['file']}`")
            lines.append(
                f"Category: **{failure['failure_category']}** "
                f"(confidence: {failure['confidence']})"
            )

            if failure["evidence"]:
                lines.append(
                    "Matched evidence: " + ", ".join(
                        f"`{item}`" for item in failure["evidence"]
                    )
                )

            for error in failure["errors"]:
                lines.extend(["", f"> {error}"])

            ai_result = failure.get("ai_explanation")
            if ai_result:
                lines.extend(["", "**AI-assisted explanation:**"])
                if ai_result["status"] == "success":
                    lines.append(ai_result["explanation"])
                else:
                    lines.append(
                        f"Not available ({ai_result['status']}): "
                        f"{ai_result['reason']}"
                    )

            lines.append("")

    if summary["root_errors"]:
        lines.extend(["", "## Report-level errors", ""])
        for error in summary["root_errors"]:
            lines.append(f"- {error.get('message', str(error))}")

    lines.extend([
        "",
        "---",
        "Failure categories are heuristic classifications based on error text, "
        "not confirmed root causes.",
    ])

    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(
        description="Analyze a Playwright JSON test report."
    )
    parser.add_argument(
        "report",
        nargs="?",
        default="playwright-report.json",
        help="Path to the Playwright JSON report",
    )
    parser.add_argument(
        "--output",
        default="reports/playwright-analysis.md",
        help="Markdown report output path",
    )
    parser.add_argument(
        "--ai-explanations",
        action="store_true",
        help="Request advisory AI explanations for failed tests.",
    )
    parser.add_argument(
        "--max-ai-explanations",
        type=int,
        default=5,
        help="Maximum failures to send for AI explanations (default: 5).",
    )
    args = parser.parse_args()

    if args.max_ai_explanations < 0:
        parser.error("--max-ai-explanations cannot be negative")

    report_path = Path(args.report)
    if not report_path.is_file():
        parser.error(f"Report file not found: {report_path}")

    report = json.loads(report_path.read_text(encoding="utf-8-sig"))
    summary = analyze(report, ai_explanations=args.ai_explanations, max_ai_explanations=args.max_ai_explanations)

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(markdown(summary), encoding="utf-8")

    print(f"Total tests: {summary['total']}")
    for status in ("passed", "failed", "flaky", "skipped", "unknown"):
        print(f"{status.title()}: {summary['counts'][status]}")
    print(f"Failure categories: {dict(summary['failure_categories'])}")
    if args.ai_explanations:
        ai_statuses = Counter(
            item.get("ai_explanation", {}).get("status", "not_requested")
            for item in summary["failures"]
        )
        print(f"AI explanation statuses: {dict(ai_statuses)}")
    print(f"Markdown report: {output_path}")


if __name__ == "__main__":
    main()
