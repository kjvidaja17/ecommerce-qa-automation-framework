import unittest

from scripts.analyze_playwright import analyze, classify, markdown


class PlaywrightAnalyzerTests(unittest.TestCase):
    def setUp(self):
        self.report = {
            "suites": [{
                "title": "API",
                "file": "tests/api/sample.spec.ts",
                "specs": [{
                    "title": "API-001 - sample test",
                    "file": "tests/api/sample.spec.ts",
                    "tests": [
                        {
                            "projectName": "api",
                            "status": "expected",
                            "results": [{"status": "passed", "retry": 0, "errors": []}],
                        },
                        {
                            "projectName": "api",
                            "status": "unexpected",
                            "results": [{
                                "status": "failed",
                                "retry": 0,
                                "errors": [{"message": "Expected value was different"}],
                            }],
                        },
                        {
                            "projectName": "chromium",
                            "status": "flaky",
                            "results": [
                                {"status": "failed", "retry": 0, "errors": []},
                                {"status": "passed", "retry": 1, "errors": []},
                            ],
                        },
                        {
                            "projectName": "webkit",
                            "status": "skipped",
                            "results": [{"status": "skipped", "retry": 0, "errors": []}],
                        },
                    ],
                }],
            }],
            "errors": [],
        }

    def test_classifies_all_four_outcomes(self):
        from scripts.analyze_playwright import collect_tests
        tests = list(collect_tests(self.report["suites"]))
        self.assertEqual(
            [classify(test) for test in tests],
            ["passed", "failed", "flaky", "skipped"],
        )

    def test_counts_tests_and_projects(self):
        result = analyze(self.report)
        self.assertEqual(result["total"], 4)
        self.assertEqual(result["counts"]["passed"], 1)
        self.assertEqual(result["counts"]["failed"], 1)
        self.assertEqual(result["counts"]["flaky"], 1)
        self.assertEqual(result["counts"]["skipped"], 1)
        self.assertEqual(result["projects"]["api"]["failed"], 1)

    def test_includes_failure_message_in_markdown(self):
        result = analyze(self.report)
        output = markdown(result)
        self.assertIn("Expected value was different", output)
        self.assertIn("API-001 - sample test", output)

    def test_failed_test_gets_failure_category(self):
        result = analyze(self.report)
        failure = result["failures"][0]
        self.assertEqual(failure["failure_category"], "assertion")
        self.assertEqual(failure["confidence"], "medium")
        self.assertIn("assertion", result["failure_categories"])

    def test_markdown_includes_failure_diagnosis(self):
        output = markdown(analyze(self.report))
        self.assertIn("## Failure categories", output)
        self.assertIn("Category: **assertion**", output)
        self.assertIn("heuristic classifications", output)

    def test_passed_test_counts_remain_unchanged(self):
        result = analyze(self.report)
        self.assertEqual(result["counts"]["passed"], 1)
        self.assertEqual(result["counts"]["failed"], 1)


if __name__ == "__main__":
    unittest.main()
