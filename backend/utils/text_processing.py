import re
import unicodedata


def clean_text(text):
    text = unicodedata.normalize("NFC", str(text))
    return re.sub(r"\s+", " ", text).strip()


def tokenize_text(text):
    return re.findall(
        r"\b\w+(?:\+\+|#)?",
        clean_text(text).lower()
    )


def word_count(text):
    return len(tokenize_text(text))


def unique_word_ratio(text):
    tokens = tokenize_text(text)

    return len(set(tokens)) / max(len(tokens), 1)


def word_overlap(candidate, reference):
    candidate_words = set(tokenize_text(candidate))
    reference_words = set(tokenize_text(reference))

    return (
        len(candidate_words & reference_words)
        / max(len(reference_words), 1)
    )


def jaccard_similarity(text1, text2):
    words1 = set(tokenize_text(text1))
    words2 = set(tokenize_text(text2))

    return (
        len(words1 & words2)
        / max(len(words1 | words2), 1)
    )


def calculate_keyword_coverage(candidate, keywords):

    keyword_list = [
        k.strip()
        for k in re.split(r"[,;|\n]+", keywords)
        if k.strip()
    ]

    candidate_tokens = tokenize_text(candidate)

    matched = 0

    for keyword in keyword_list:

        tokens = tokenize_text(keyword)

        if not tokens:
            continue

        size = len(tokens)

        found = any(
            candidate_tokens[i:i + size] == tokens
            for i in range(
                len(candidate_tokens) - size + 1
            )
        )

        if found:
            matched += 1

    return matched / max(len(keyword_list), 1)