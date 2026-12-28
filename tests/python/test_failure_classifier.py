import unittest

from scripts.failure_classifier import classify_failure


class FailureClassifierTests(unittest.TestCase):
    def test_classifies_assertion_failure(self):
        result = classify_failure(["Expected true, received false"])
        self.assertEqual(result["category"], "assertion")

    def test_classifies_timeout(self):
        result = classify_failure(["Test timed out after 5000ms"])
        self.assertEqual(result["category"], "timeout")

    def test_classifies_network_failure(self):
        result = classify_failure(["net::ERR_CONNECTION_REFUSED"])
        self.assertEqual(result["category"], "network")

    def test_classifies_authentication_failure(self):
        result = classify_failure(["HTTP 401 Unauthorized"])
        self.assertEqual(result["category"], "authentication")

    def test_classifies_database_failure(self):
        result = classify_failure([
            "SASL SCRAM authentication failed in PostgreSQL"
        ])
        self.assertEqual(result["category"], "database")

    def test_classifies_environment_failure(self):
        result = classify_failure([
            "Missing environment variable DATABASE_URL"
        ])
        self.assertEqual(result["category"], "environment")

    def test_unknown_failure_has_low_confidence(self):
        result = classify_failure(["Unexpected application behavior"])
        self.assertEqual(result["category"], "unknown")
        self.assertEqual(result["confidence"], "low")

    def test_empty_errors_are_handled(self):
        result = classify_failure([])
        self.assertEqual(result["category"], "unknown")
        self.assertEqual(result["confidence"], "low")


if __name__ == "__main__":
    unittest.main()
