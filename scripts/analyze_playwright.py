import argparse
import json
from collections import Counter
from pathlib import Path

try:
    from .failure_classifier import classify_failure
except ImportError:
    from failure_classifier import classify_failure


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


def analyze(report):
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

    return {
        "total": len(tests),
        "counts": counts,
        "projects": projects,
        "failures": failures,
        "failure_categories": failure_categories,
        "root_errors": report.get("errors", []),
    }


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
    args = parser.parse_args()

    report_path = Path(args.report)
    if not report_path.is_file():
        parser.error(f"Report file not found: {report_path}")

    report = json.loads(report_path.read_text(encoding="utf-8-sig"))
    summary = analyze(report)

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(markdown(summary), encoding="utf-8")

    print(f"Total tests: {summary['total']}")
    for status in ("passed", "failed", "flaky", "skipped", "unknown"):
        print(f"{status.title()}: {summary['counts'][status]}")
    print(f"Failure categories: {dict(summary['failure_categories'])}")
    print(f"Markdown report: {output_path}")


if __name__ == "__main__":
    main()
