import unittest

from scripts.analyze_playwright import analyze, markdown


def sample_report():
    return {
        "suites": [{
            "title": "Storefront",
            "file": "tests/ui/storefront.spec.ts",
            "specs": [{
                "title": "UI-013 variant selection",
                "tests": [{
                    "projectName": "ui-chromium",
                    "status": "unexpected",
                    "results": [{
                        "status": "failed",
                        "errors": [{"message": "Expected true, received false"}],
                    }],
                }],
            }],
        }],
    }


class AIAnalyzerIntegrationTests(unittest.TestCase):
    def test_ai_is_disabled_by_default(self):
        summary = analyze(sample_report())

        self.assertEqual(summary["counts"]["failed"], 1)
        self.assertNotIn("ai_explanation", summary["failures"][0])

    def test_ai_explanation_is_attached_when_enabled(self):
        def fake_explainer(failure):
            return {
                "status": "success",
                "reason": "",
                "explanation": "Check the variant selection state.",
            }

        summary = analyze(
            sample_report(),
            ai_explanations=True,
            explainer=fake_explainer,
        )

        self.assertEqual(
            summary["failures"][0]["ai_explanation"]["status"],
            "success",
        )
        self.assertEqual(summary["counts"]["failed"], 1)

    def test_markdown_includes_ai_explanation(self):
        def fake_explainer(failure):
            return {
                "status": "success",
                "reason": "",
                "explanation": "Inspect the selected variant state.",
            }

        summary = analyze(
            sample_report(),
            ai_explanations=True,
            explainer=fake_explainer,
        )

        self.assertIn("AI-assisted explanation", markdown(summary))
        self.assertIn("Inspect the selected variant state.", markdown(summary))

    def test_ai_explanation_limit_is_respected(self):
        report = sample_report()
        second = sample_report()["suites"][0]["specs"][0]
        second["title"] = "UI-014 another failure"
        report["suites"][0]["specs"].append(second)

        calls = []

        def fake_explainer(failure):
            calls.append(failure["title"])
            return {
                "status": "success",
                "reason": "",
                "explanation": "Diagnostic suggestion.",
            }

        summary = analyze(
            report,
            ai_explanations=True,
            max_ai_explanations=1,
            explainer=fake_explainer,
        )

        self.assertEqual(len(calls), 1)
        self.assertEqual(
            summary["failures"][1]["ai_explanation"]["status"],
            "skipped",
        )


if __name__ == "__main__":
    unittest.main()