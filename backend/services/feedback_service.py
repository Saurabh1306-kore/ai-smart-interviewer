from backend.utils.text_processing import (
    tokenize_text
)

import re


def generate_feedback(
    candidate_answer,
    expected_keywords,
    evaluation
):

    candidate_tokens = tokenize_text(
        candidate_answer
    )

    keywords = [
        k.strip()
        for k in re.split(
            r"[,;|\n]+",
            expected_keywords
        )
        if k.strip()
    ]

    matched = []
    missing = []

    for keyword in keywords:

        tokens = tokenize_text(keyword)
        size = len(tokens)

        found = bool(tokens) and any(
            candidate_tokens[i:i + size] == tokens
            for i in range(
                len(candidate_tokens) - size + 1
            )
        )

        if found:
            matched.append(keyword)

        else:
            missing.append(keyword)

    suggestions = []

    if evaluation["review_required"]:

        suggestions.append(
            "The ML evaluation is uncertain. "
            "Compare your answer with the reference."
        )

    if matched:

        suggestions.append(
            "Expected terms mentioned: "
            + ", ".join(matched)
        )

    if missing:

        suggestions.append(
            "Review these expected concepts: "
            + ", ".join(missing)
        )

    if len(candidate_tokens) < 5:

        suggestions.append(
            "Consider adding an explanation "
            "or a relevant example."
        )

    if not suggestions:

        suggestions.append(
            "Continue practicing similar questions."
        )

    return {
        "matched_keywords": matched,
        "missing_keywords": missing,
        "suggestions": suggestions
    }