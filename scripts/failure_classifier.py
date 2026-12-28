import re


PATTERNS = {
    "authentication": [
        r"\b401\b", r"\b403\b", r"unauthorized",
        r"forbidden", r"authentication failed",
        r"invalid credentials", r"invalid token",
    ],
    "database": [
        r"postgres", r"postgresql", r"pg-pool",
        r"scram", r"sqlstate", r"database connection",
        r"relation .* does not exist",
    ],
    "network": [
        r"econnrefused", r"err_connection_refused",
        r"enotfound", r"econnreset", r"fetch failed",
        r"network error", r"socket hang up",
    ],
    "timeout": [
        r"timed out", r"timeout", r"exceeded.*timeout",
        r"waiting for .* failed",
    ],
    "environment": [
        r"missing environment", r"environment variable",
        r"configuration missing", r"enoent",
        r"no such file or directory",
    ],
    "assertion": [
        r"assertionerror", r"expect\(.*\)", r"\bexpected\b",
        r"expected .* received", r"tohave",
        r"toequal", r"tobe",
    ],
}


def classify_failure(errors):
    text = "\n".join(str(error) for error in errors if error).lower()

    if not text.strip():
        return {
            "category": "unknown",
            "confidence": "low",
            "evidence": [],
        }

    database_matches = [
        pattern for pattern in PATTERNS["database"]
        if re.search(pattern, text, re.IGNORECASE)
    ]

    if database_matches:
        return {
            "category": "database",
            "confidence": "high" if len(database_matches) > 1 else "medium",
            "evidence": database_matches,
        }

    for category, patterns in PATTERNS.items():
        if category == "database":
            continue

        matches = [
            pattern for pattern in patterns
            if re.search(pattern, text, re.IGNORECASE)
        ]

        if matches:
            return {
                "category": category,
                "confidence": "high" if len(matches) > 1 else "medium",
                "evidence": matches,
            }

    return {
        "category": "unknown",
        "confidence": "low",
        "evidence": [],
    }
