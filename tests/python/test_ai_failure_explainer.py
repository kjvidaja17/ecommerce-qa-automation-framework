import json
import unittest
from unittest.mock import patch

from scripts.ai_failure_explainer import (
    explain_failure,
    extract_output_text,
    sanitize,
)


class FakeResponse:
    def __init__(self, payload):
        self.payload = json.dumps(payload).encode("utf-8")

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self):
        return self.payload


class AIExplainerTests(unittest.TestCase):
    def setUp(self):
        self.failure = {
            "failure_category": "assertion",
            "title": "UI-013 variant selection",
            "file": "tests/ui/storefront.spec.ts",
            "errors": ["Expected true, received false"],
        }

    def test_missing_key_skips_without_request(self):
        with patch.dict("os.environ", {}, clear=True):
            result = explain_failure(self.failure, api_key="")

        self.assertEqual(result["status"], "skipped")

    def test_extracts_responses_api_text(self):
        response = {
            "output": [{
                "type": "message",
                "content": [{
                    "type": "output_text",
                    "text": "Likely an assertion mismatch.",
                }],
            }]
        }

        self.assertEqual(
            extract_output_text(response),
            "Likely an assertion mismatch.",
        )

    def test_successful_explanation(self):
        response = {
            "output": [{
                "type": "message",
                "content": [{
                    "type": "output_text",
                    "text": "Check the variant selection state.",
                }],
            }]
        }

        with patch(
            "urllib.request.urlopen",
            return_value=FakeResponse(response),
        ) as mocked:
            result = explain_failure(self.failure, api_key="test-key")

        self.assertEqual(result["status"], "success")
        self.assertIn("variant selection", result["explanation"])
        self.assertEqual(mocked.call_args.kwargs["timeout"], 30)

    def test_request_disables_response_storage(self):
        response = {
            "output": [{
                "type": "message",
                "content": [{
                    "type": "output_text",
                    "text": "Diagnostic explanation.",
                }],
            }]
        }

        captured = {}

        def fake_opener(request, timeout):
            captured["request"] = request
            captured["timeout"] = timeout
            return FakeResponse(response)

        result = explain_failure(
            self.failure,
            api_key="test-key",
            opener=fake_opener,
        )

        payload = json.loads(captured["request"].data.decode("utf-8"))

        self.assertEqual(result["status"], "success")
        self.assertFalse(payload["store"])
        self.assertEqual(captured["timeout"], 30)
        self.assertEqual(
            captured["request"].get_header("Authorization"),
            "Bearer test-key",
        )

    def test_request_payload_redacts_sensitive_values(self):
        failure = {
            **self.failure,
            "errors": [
                "password=SuperSecret123",
                "Authorization: Bearer abc123token",
                "Request failed: https://example.test/?access_token=privatevalue",
                "OPENAI_API_KEY=sk-abcdefghijklmnop",
            ],
        }

        response = {
            "output": [{
                "type": "message",
                "content": [{
                    "type": "output_text",
                    "text": "Sanitization test.",
                }],
            }]
        }

        captured = {}

        def fake_opener(request, timeout):
            captured["payload"] = json.loads(request.data.decode("utf-8"))
            return FakeResponse(response)

        result = explain_failure(
            failure,
            api_key="test-key",
            opener=fake_opener,
        )

        serialized = json.dumps(captured["payload"])

        self.assertEqual(result["status"], "success")
        for secret in (
            "SuperSecret123",
            "abc123token",
            "privatevalue",
            "sk-abcdefghijklmnop",
        ):
            self.assertNotIn(secret, serialized)

    def test_api_failure_is_graceful(self):
        def failing_opener(*args, **kwargs):
            raise OSError("connection unavailable")

        result = explain_failure(
            self.failure,
            api_key="test-key",
            opener=failing_opener,
        )

        self.assertEqual(result["status"], "error")
        self.assertEqual(result["explanation"], "")

    def test_sensitive_token_patterns_are_redacted(self):
        value = (
            "Bearer abc123 sk-abcdefghijklmnop "
            "password=SuperSecret123 "
            "access_token=privatevalue"
        )
        result = sanitize(value)

        self.assertNotIn("abc123", result)
        self.assertNotIn("sk-abcdefghijklmnop", result)
        self.assertNotIn("SuperSecret123", result)
        self.assertNotIn("privatevalue", result)


if __name__ == "__main__":
    unittest.main()