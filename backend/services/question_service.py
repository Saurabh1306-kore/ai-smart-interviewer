import pandas as pd

from functools import lru_cache
from backend.config import QUESTION_BANK_PATH


class QuestionService:

    def __init__(self):

        self.df = pd.read_csv(
            QUESTION_BANK_PATH
        ).fillna("")

        print(
            f"Question bank loaded: "
            f"{len(self.df)} questions"
        )


    def get_roles(self):

        return sorted(
            self.df["Job_Role"].unique().tolist()
        )


    def get_topics(self, job_role):

        filtered = self.df[
            self.df["Job_Role"] == job_role
        ]

        return sorted(
            filtered["Topic"].unique().tolist()
        )


    def get_questions(
        self,
        job_role,
        difficulty=None,
        topic=None,
        limit=10
    ):

        filtered = self.df[
            self.df["Job_Role"] == job_role
        ]

        if difficulty:
            filtered = filtered[
                filtered["Difficulty"] == difficulty
            ]

        if topic:
            filtered = filtered[
                filtered["Topic"] == topic
            ]

        if filtered.empty:
            return []

        filtered = filtered.sample(
            n=min(limit, len(filtered))
        )

        public_columns = [
            "Question_ID",
            "Job_Role",
            "Difficulty",
            "Topic",
            "Question"
        ]

        return filtered[
            public_columns
        ].to_dict(orient="records")


    def get_question_by_id(self, question_id):

        result = self.df[
            self.df["Question_ID"].astype(str)
            == str(question_id)
        ]

        if result.empty:
            return None

        return result.iloc[0].to_dict()


@lru_cache(maxsize=1)
def get_question_service():
    return QuestionService()