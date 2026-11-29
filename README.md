# AI-Powered Adaptive Mock Interview and Personalized Feedback System

**AI Smart Interviewer** — A machine learning-based platform for technical and HR interview preparation.

## Overview

AI Smart Interviewer provides role-specific mock interviews, adaptive question difficulty, experimental automated answer evaluation and personalized feedback. It supports text, voice, and voice with optional camera-position guidance.

## Problem statement

Conventional interview preparation often lacks interactive practice, individualized feedback and adaptive difficulty. This academic project explores how machine learning and natural language processing can support structured interview practice.

## Objectives

- Provide role-specific, configurable mock interviews.
- Evaluate answer relevance and estimate answer scores using ML and NLP.
- Adapt difficulty and provide actionable feedback, performance history and downloadable reports.

## Features

- 700 questions across seven roles: Python Developer, Java Developer, Software Engineer, Data Analyst, AI/ML Engineer, Electronics Engineer and HR Interview.
- Beginner, Intermediate and Advanced difficulty; topic selection; adaptive difficulty.
- Question-count or duration-based sessions (1–60 minutes, using predefined options).
- Text, voice and voice + camera modes.
- Answer evaluation, reference answers, keyword feedback and uncertainty flags.
- Performance dashboard, interview history with filters, ML diagnostics and PDF reports.
- Browser-side MediaPipe face-position guidance; camera observations do not contribute to answer scores.

## Architecture

```mermaid
flowchart TD
    A[React / Vite frontend] --> B[FastAPI backend]
    B --> C[Question bank and adaptive session service]
    B --> D[ML and NLP evaluation]
    D --> E[Personalized feedback]
    B --> F[(SQLite)]
    F --> G[Results and PDF reports]
    A --> H[Browser speech and MediaPipe camera guidance]
```

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Recharts, Axios |
| Backend | Python 3.12, FastAPI, Uvicorn |
| Database | SQLite, SQLAlchemy |
| ML and NLP | scikit-learn, pandas, NumPy, Sentence Transformers, TF-IDF |
| Camera and voice | MediaPipe Tasks Vision, browser speech APIs |
| Reports | ReportLab |
| Development | VS Code, Jupyter Notebook, Git |

## Machine learning methods

| Method | Application |
|---|---|
| Logistic Regression | Answer relevance classification |
| Naive Bayes | Probabilistic answer classification |
| K-Nearest Neighbors (KNN) | Answer classification; selected best classifier |
| Support Vector Machine (SVM) | Answer classification |
| Decision Tree | Rule-based answer classification |
| Multiple Linear Regression | Estimated answer score prediction |
| K-Means | Clustering individual response patterns |
| Principal Component Analysis (PCA) | Dimensionality reduction for analysis |
| Voting Ensemble | Combined classifier prediction and consistency checking |

NLP features include TF-IDF similarity, sentence embeddings (all-MiniLM-L6-v2), cosine similarity, keyword coverage and answer-length features. Classifier and regression outputs may disagree; uncertain evaluations are flagged for review.

## Dataset and methodology

The original dataset contains 6,300 synthetic candidate responses for 700 questions, with three answer labels: Relevant, Partially Relevant and Irrelevant. After duplicate handling, 6,061 samples were used in a question-group-aware split:

| Split | Samples |
|---|---:|
| Training | 4,222 |
| Validation | 913 |
| Test | 926 |

The workflow includes cleaning, feature engineering, group-aware splitting, model training, validation-based model selection and held-out evaluation. A separate 210-response human review sample was prepared; human review remains pending.

## Experimental results

### Classifier validation accuracy

| Model | Accuracy |
|---|---:|
| KNN | 85.65% |
| SVM | 85.21% |
| Voting Ensemble | 84.34% |
| Decision Tree | 80.39% |
| Logistic Regression | 74.59% |
| Naive Bayes | 70.32% |

### Selected KNN classifier — held-out synthetic test set

| Metric | Value |
|---|---:|
| Accuracy | 87.58% |
| Precision | 87.87% |
| Recall | 87.72% |
| F1 score | 87.79% |

### Regression and unsupervised analysis

| Metric | Value |
|---|---:|
| MAE | 14.77 |
| MSE | 353.30 |
| RMSE | 18.80 |
| R² | 0.670 |
| K-Means training silhouette score | 0.505 |
| PCA explained variance (2 components) | 52.46% |

![Model comparison](reports/graphs/model_comparison.png)

![Confusion matrix](reports/graphs/confusion_matrix.png)

These metrics describe experimental performance on synthetic data, not verified accuracy on real interview candidates.

## Project structure

```text
ai-smart-interviewer/
├── backend/             # API, services, database definitions
├── datasets/            # Question bank and ML datasets
├── frontend/            # React application and camera assets
├── ml/saved_models/     # Serialized trained models
├── notebooks/           # ML training and evaluation notebook
├── reports/             # Evaluation metrics and graphs
├── requirements.txt
└── README.md
```

## Local installation (Windows PowerShell)

Prerequisites: Python 3.12, Node.js compatible with the included Vite version, npm and Git. The project was developed with Python 3.12.13 and Node.js 26.13.1.

```powershell
git clone https://github.com/Saurabh1306-kore/ai-smart-interviewer.git
cd ai-smart-interviewer
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Replace `Saurabh1306-kore` with the repository owner's username. Initial model loading may require internet access to retrieve the Sentence Transformers model. Use only trusted serialized model files.

Start the backend from the project root:

```powershell
python -m uvicorn backend.main:app --reload
```

In a separate terminal, from the project root:

```powershell
cd frontend
npm ci
npm run dev
```

If the lockfile is unavailable, use `npm install` instead of `npm ci`.

- Website: http://localhost:5173
- API documentation: http://127.0.0.1:8000/docs
- API health: http://127.0.0.1:8000/api/health

The local SQLite database is initialized by the backend; existing private interview records are not distributed. Voice and camera features require compatible browsers and permissions. Camera access generally requires localhost or HTTPS.

## Jupyter Notebook

Open `notebooks/AI_Smart_Interviewer_ML.ipynb` in VS Code or Jupyter using the project Python environment. The notebook documents the ML workflow. Re-running all training cells may require regenerating excluded intermediate embeddings and downloading pretrained assets.

## Limitations and responsible use

- Synthetic training data and pending human review limit generalization to real candidates.
- Automated scores are experimental estimates, not hiring recommendations or verified measures of ability.
- Camera guidance is approximate and does not assess competence, honesty or personality.
- Browser speech recognition availability and processing depend on the browser provider.
- This version is a local academic prototype. Authentication, per-user data isolation and deployment security must be implemented before exposing interview history or report APIs to the public.

## Future scope

Independent real-answer validation, improved scoring calibration, broader question coverage, secure user accounts, per-user history and production deployment.

## Project status

Core local functionality and frontend production build have passed developer testing. Human validation and public application deployment remain pending.

