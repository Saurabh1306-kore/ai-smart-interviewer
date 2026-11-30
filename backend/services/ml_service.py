
import json
import joblib
import numpy as np
import pandas as pd

from functools import lru_cache
from backend.services.review_policy import review_reasons, POLICY_VERSION
from backend.services.embedding_runtime import create_embedding_model

from backend.config import MODELS_DIR, MODEL_CONFIG_PATH

from backend.utils.text_processing import (
    clean_text,
    word_count,
    unique_word_ratio,
    word_overlap,
    jaccard_similarity,
    calculate_keyword_coverage
)


class MLService:

    def __init__(self):

        print("Loading ML models...")

        with open(
            MODEL_CONFIG_PATH,
            encoding="utf-8"
        ) as file:
            self.config = json.load(file)

        self.classifier = joblib.load(
            MODELS_DIR / "best_classifier.joblib"
        )

        self.regressor = joblib.load(
            MODELS_DIR / "linear_regression.joblib"
        )

        self.voting = joblib.load(
            MODELS_DIR / "voting_ensemble.joblib"
        )

        self.tfidf = joblib.load(
            MODELS_DIR / "tfidf_vectorizer.joblib"
        )

        self.preprocessor = joblib.load(
            MODELS_DIR / "preprocessor.joblib"
        )

        self.pca = joblib.load(
            MODELS_DIR / "pca.joblib"
        )

        self.kmeans = joblib.load(
            MODELS_DIR / "kmeans.joblib"
        )

        self.embedding_model = create_embedding_model(self.config["embedding_model"])

        print("ALL ML MODELS LOADED SUCCESSFULLY")


    def evaluate(
        self,
        question,
        reference_answer,
        candidate_answer,
        expected_keywords,
        difficulty,
        job_role
    ):

        # 1. Clean text

        q = clean_text(question)
        r = clean_text(reference_answer)
        c = clean_text(candidate_answer)
        keywords = clean_text(expected_keywords)

        if not c:
            raise ValueError(
                "Candidate answer cannot be empty."
            )

        # 2. Semantic embeddings

        q_emb, r_emb, c_emb = (
            self.embedding_model.encode(
                [q, r, c],
                normalize_embeddings=True
            )
        )

        # 3. TF-IDF vectors

        vectors = self.tfidf.transform([q, r, c])

        q_vec = vectors[0]
        r_vec = vectors[1]
        c_vec = vectors[2]

        # 4. Feature extraction

        features = {

            "Candidate_Word_Count":
                word_count(c),

            "Reference_Word_Count":
                word_count(r),

            "Candidate_Character_Count":
                len(c),

            "Answer_Length_Ratio":
                word_count(c) /
                max(word_count(r), 1),

            "Unique_Word_Ratio":
                unique_word_ratio(c),

            "Word_Overlap":
                word_overlap(c, r),

            "Jaccard_Similarity":
                jaccard_similarity(c, r),

            "Question_Answer_Overlap":
                jaccard_similarity(q, c),

            "Keyword_Coverage":
                calculate_keyword_coverage(
                    c, keywords
                ),

            "Semantic_Similarity":
                float(np.clip(
                    np.dot(c_emb, r_emb), -1, 1
                )),

            "Question_Answer_Semantic_Similarity":
                float(np.clip(
                    np.dot(q_emb, c_emb), -1, 1
                )),

            "Encoded_Difficulty":
                self.config["difficulty_mapping"][
                    difficulty
                ],

            "TFIDF_Similarity":
                float(c_vec.multiply(r_vec).sum()),

            "Question_Answer_TFIDF":
                float(c_vec.multiply(q_vec).sum()),

            "Job_Role": job_role
        }

        # 5. Preprocessing

        X = self.preprocessor.transform(
            pd.DataFrame([features])[
                self.config["input_features"]
            ]
        )

        # 6. Classification

        predicted_class = int(
            self.classifier.predict(X)[0]
        )

        predicted_label = self.config[
            "label_mapping"
        ][str(predicted_class)]

        confidence = float(
            np.max(
                self.classifier.predict_proba(X)[0]
            )
        ) * 100

        # 7. Voting ensemble

        voting_class = int(
            self.voting.predict(X)[0]
        )

        voting_label = self.config[
            "label_mapping"
        ][str(voting_class)]

        # 8. Score prediction

        score = float(np.clip(
            self.regressor.predict(X)[0],
            0, 100
        ))

        # 9. PCA and clustering

        reduced = self.pca.transform(X)

        cluster = int(
            self.kmeans.predict(reduced)[0]
        )

        # 10. Consistency checking

        if score >= 75:
            score_label = "Relevant"

        elif score >= 35:
            score_label = "Partially Relevant"

        else:
            score_label = "Irrelevant"

        agreement = len(set([
            predicted_label,
            voting_label,
            score_label
        ])) == 1

        reasons = review_reasons(predicted_label, voting_label, score_label, score, confidence)
        review_required = bool(reasons)

        status = (
            "Needs Review"
            if review_required
            else "Consistent Prediction"
        )

        # 11. Feedback

        if review_required:

            feedback = (
                "The evaluation is uncertain: " + "; ".join(reasons) + ". "
                "Review the reference answer and "
                "expected key concepts."
            )

        else:

            feedback = (
                "The models agree on this evaluation. "
                "Compare your answer with the "
                "reference answer for improvement."
            )

        # 12. Final response

        return {

            "predicted_label": predicted_label,

            "voting_label": voting_label,

            "score_based_label": score_label,

            "predicted_score": round(score, 2),

            "model_confidence":
                round(confidence, 2),

            "semantic_similarity":
                round(
                    features["Semantic_Similarity"],
                    4
                ),

            "keyword_coverage":
                round(
                    features["Keyword_Coverage"] * 100,
                    2
                ),

            "tfidf_similarity":
                round(
                    features["TFIDF_Similarity"],
                    4
                ),

            "response_cluster": cluster,

            "evaluation_status": status,

            "review_required": review_required,
            "review_reasons": reasons,
            "review_policy_version": POLICY_VERSION,

            "feedback": feedback,

            "evaluation_type":
                "Experimental ML estimate"
        }


@lru_cache(maxsize=1)
def get_ml_service():
    return MLService()
