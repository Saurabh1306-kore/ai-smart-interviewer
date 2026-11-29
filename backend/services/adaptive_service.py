DIFFICULTY_LEVELS = [
    "Beginner",
    "Intermediate",
    "Advanced"
]


def adjust_difficulty(
    current_difficulty,
    score,
    review_required=False,
    adaptive_enabled=True
):

    if not adaptive_enabled:

        return current_difficulty

    # Do not change difficulty using uncertain results
    if review_required:

        return current_difficulty

    index = DIFFICULTY_LEVELS.index(
        current_difficulty
    )

    # Increase difficulty
    if score >= 80:

        index = min(index + 1, 2)

    # Decrease difficulty
    elif score < 40:

        index = max(index - 1, 0)

    # Otherwise maintain difficulty

    return DIFFICULTY_LEVELS[index]