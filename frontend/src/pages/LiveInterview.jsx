import { ConversationPrompt } from "../components/ConversationPanel";
import { lazy, Suspense, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Flag, Send, Volume2 } from "lucide-react";
import { StudioControls, SavedQuestions } from "../components/StudioTools";
import VoiceInput from "../components/VoiceInput";
import AIInterviewer from "../components/AIInterviewer";
import { finishInterview, getSession, submitAnswer, navigateQuestion } from "../services/api";
import {
    Alert, Badge, Icon, MeterBar, ScoreRing, Skeleton,
    clampPercent, errorMessage, labelTone
} from "../components/ui";

// The MediaPipe runtime is only downloaded when a Voice + Camera interview is open.
const CameraMonitor = lazy(() => import("../components/CameraMonitor"));

const SIMILARITY_FIELDS = [
    ["semantic_similarity", "Semantic similarity"],
    ["tfidf_similarity", "TF-IDF similarity"],
    ["cosine_similarity", "Cosine similarity"]
];

function similarityValue(raw) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return null;
    return n <= 1 ? n * 100 : n;
}

function clock(totalSeconds) {
    return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

export default function LiveInterview() {

    const { id } = useParams();
    const navigate = useNavigate();

    const experience = new URLSearchParams(window.location.search).get("experience") === "realistic" ? "realistic" : "practice";
    const personality = new URLSearchParams(window.location.search).get("personality") || "professional";
    const [speaking, setSpeaking] = useState(false);
    const [session, setSession] = useState(null);
    const [question, setQuestion] = useState(null);
    const [answer, setAnswer] = useState("");
    const [feedback, setFeedback] = useState(null);
    const [remaining, setRemaining] = useState(null);
    const [clockOffset, setClockOffset] = useState(0);
    const [busy, setBusy] = useState(false);
    const [evaluating, setEvaluating] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        getSession(id)
            .then(data => {
                setSession(data.session);
                setClockOffset(Date.parse(data.session.server_now) - Date.now());
                setQuestion(data.question);

                if (data.session.status === "Completed") {
                    navigate(`/results/${id}`, { replace: true });
                }
            })
            .catch(e => setError(errorMessage(e)));
    }, [id, navigate]);

    useEffect(() => {
        if (!session?.deadline_at || session.status !== "In Progress") return;
        const tick = () => setRemaining(Math.max(0, Math.ceil(
            (Date.parse(session.deadline_at) - Date.now() - clockOffset) / 1000
        )));
        tick();
        const timer = setInterval(tick, 250);
        return () => clearInterval(timer);
    }, [session?.deadline_at, session?.status, clockOffset]);

    useEffect(() => {
        if (remaining !== 0 || busy || session?.status !== "In Progress") return;
        let active = true;
        const check = () => getSession(id).then(data => {
            if (!active) return;
            if (data.session.status === "Completed") navigate(`/results/${id}`, { replace: true });
        }).catch(e => { if (active) setError(errorMessage(e)); });
        check();
        const timer = setInterval(check, 2000);
        return () => { active = false; clearInterval(timer); };
    }, [remaining, busy, session?.status, id, navigate]);



    async function handleSubmit() {

        if (!answer.trim() || !question || busy || remaining === 0) return;

        setBusy(true);
        window.speechSynthesis?.cancel();
        setEvaluating(true);
        setError("");

        try {
            const result = await submitAnswer(id, {
                question_id: question.Question_ID,
                candidate_answer: answer
            });

            setSession(result.session);
            if (experience === "realistic") {
                setFeedback(null);
                if (result.session.status === "Completed") navigate(`/results/${id}`);
            } else setFeedback(result);
            setQuestion(result.next_question);
            setAnswer("");

        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
            setEvaluating(false);
        }
    }

    async function moveQuestion(action, target) {
        if (busy || feedback || !question || remaining === 0) return;
        if (answer.trim() && !window.confirm("Discard the unsent draft and move to another question?")) return;
        setBusy(true); setError(""); window.speechSynthesis?.cancel();
        try {
            const result = await navigateQuestion(id, {action, target, current_id: question.Question_ID});
            setSession(result.session); setQuestion(result.question); setAnswer("");
        } catch(e) { setError(errorMessage(e)); }
        finally { setBusy(false); }
    }

    async function handleFinish() {

        if (!window.confirm("Finish this interview?")) return;

        setBusy(true);

        try {
            await finishInterview(id);
            navigate(`/results/${id}`);
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    if (!session) {
        return error
            ? <Alert tone="error" title="Could not load the interview">{error}</Alert>
            : (
                <div className="page-skeleton" role="status" aria-label="Loading interview">
                    <Skeleton height={34} width="45%" />
                    <Skeleton height={10} />
                    <div className="card skeleton-card"><Skeleton height={22} width="70%" /><Skeleton height={200} /></div>
                </div>
            );
    }

    const progress = session.total_questions
        ? Math.min(100, session.answered_questions / session.total_questions * 100)
        : 0;

    const inProgress = session.status === "In Progress";
    const showCamera = session.interview_mode === "Voice + Camera" && inProgress;
    const lowTime = remaining !== null && remaining <= 60;
    const evaluation = feedback?.evaluation;
    const words = answer.trim().split(/\s+/).filter(Boolean).length;

    return (
        <>
            <header className="live-head studio-head">
                <div className="live-head-info">
                    <h1>{session.job_role}</h1>
                    <div className="live-meta">
                        <span>{session.candidate_name}</span>
                        <Badge tone="brand">{session.interview_mode}</Badge><Badge>{experience === "realistic" ? "Realistic" : "Practice"}</Badge>
                        {question?.Difficulty && <Badge tone="info">{question.Difficulty}</Badge>}
                    </div>
                </div>

                <div className="live-head-actions"><StudioControls question={feedback?null:question} role={session.job_role} />
                    {session.deadline_at && inProgress && (
                        <div className={`timer ${lowTime ? "low" : ""}`} role="timer" aria-label="Time remaining">
                            <Icon name="clock" size={18} />
                            <strong>{remaining === null ? "--:--" : clock(remaining)}</strong>
                        </div>
                    )}
                    <button
                        className="btn danger"
                        onClick={handleFinish}
                        disabled={busy}
                    >
                        <Flag size={17} /> Finish interview
                    </button>
                </div>
            </header>

            <div className="progress-card">
                <div className="progress-head">
                    <span>Interview progress</span>
                    <strong>
                        {session.answered_questions}{session.duration_minutes ? " answered" : ` / ${session.total_questions}`}
                    </strong>
                </div>
                <MeterBar value={progress} />
                {session.deadline_at && inProgress && (
                    <p className="muted small-text">
                        {remaining === 0
                            ? "Time expired. Finalizing interview..."
                            : "The interview ends automatically when time runs out."}
                    </p>
                )}
            </div>

            {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}<SavedQuestions />

            <div className={`live-workspace ${showCamera ? "with-camera" : ""}`}>
                <div className="live-main">
                    {!feedback && question && inProgress && experience === "practice" && <ConversationPrompt key={question.Question_ID} session={session} personality={personality} question={question} answer={answer} />}
                    {feedback ? (
                        <section className="panel feedback-panel" aria-live="polite">
                            <div className="feedback-top">
                                <ScoreRing
                                    value={evaluation.predicted_score}
                                    display={evaluation.predicted_score}
                                    caption="out of 100"
                                />
                                <div className="feedback-summary">
                                    <h2>Answer {session.answered_questions} evaluated</h2>
                                    <div className="feedback-badges">
                                        <Badge tone={labelTone(evaluation.predicted_label)}>
                                            {evaluation.predicted_label}
                                        </Badge>
                                        {evaluation.review_required && <Badge tone="warn">Needs review</Badge>}
                                    </div>
                                    <div className="metric-stack">
                                        <MeterBar
                                            label="Keyword coverage"
                                            trailing={`${evaluation.keyword_coverage}%`}
                                            value={clampPercent(evaluation.keyword_coverage)}
                                            tone="cyan"
                                        />
                                        {SIMILARITY_FIELDS.map(([key, label]) => {
                                            const value = similarityValue(evaluation[key]);
                                            return value === null ? null : (
                                                <MeterBar
                                                    key={key}
                                                    label={label}
                                                    trailing={`${value.toFixed(1)}%`}
                                                    value={value}
                                                    tone="violet"
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {evaluation.review_required && (
                                <Alert tone="warn" title="This evaluation is uncertain">
                                    Review the reference answer before relying on this score.
                                </Alert>
                            )}

                            <div className="feedback-columns">
                                <div className="subpanel">
                                    <h3>Reference answer</h3>
                                    <p>{feedback.reference_answer}</p>
                                </div>
                                <div className="subpanel">
                                    <h3>Personalized feedback</h3>
                                    <ul className="tidy-list">
                                        {feedback.personalized_feedback.suggestions
                                            .map((text, i) => (
                                                <li key={i}>{text}</li>
                                            ))}
                                    </ul>
                                </div>
                            </div>

                            <button className="btn btn-lg"
                                onClick={() => {
                                    if (session.status === "Completed") {
                                        navigate(`/results/${id}`);
                                    } else {
                                        setFeedback(null);
                                    }
                                }}
                            >
                                {session.status === "Completed"
                                    ? "View final results"
                                    : "Next question"}
                                <ArrowRight size={18} />
                            </button>
                        </section>
                    ) : question && (
                        <section className="panel question-panel">
                            <div className="question-top">
                                <span className="q-number">Question {session.answered_questions + 1}</span>
                                <div className="chip-wrap">
                                    <Badge tone="info">{question.Difficulty}</Badge>
                                    <Badge>{question.Topic}</Badge>
                                </div>
                            </div>

                            <h2 className="question-text">{question.Question}</h2>
                            {experience === "practice" && session.selection_reason && <p className="muted small-text">{session.selection_reason}</p>}
                            <div className="subpanel"><h3>Interview timeline</h3><p>{session.answered_questions} answered · 1 current · {(session.skipped_questions || []).length} postponed</p>
                            <button type="button" className="btn secondary" disabled={busy || remaining===0} onClick={()=>moveQuestion("skip")}>Skip for now</button>
                            {(session.skipped_questions || []).map(q=><p key={q.Question_ID}><button type="button" className="btn secondary" disabled={busy || remaining===0} onClick={()=>moveQuestion("revisit",q.Question_ID)}>Revisit: {q.Question}</button></p>)}
                            <p className="muted small-text">Postponed questions do not count as answers. The interview still ends at its answer limit or deadline.</p></div>
                            {experience === "practice" && session.job_role === "HR Interview" && <p className="muted">For experience-based questions, describe the Situation, Task, Action and Result (STAR).</p>}

                            <AIInterviewer key={question.Question_ID} question={`${session.answered_questions===0 ? (personality==="friendly"?"Welcome! Take your time. ":personality==="challenging"?"Welcome. Aim for precise, specific answers. ":"Welcome to your mock interview. ") : (personality==="friendly"?"Let's continue. ":personality==="challenging"?"Next question. Be specific. ":"Moving to the next question. ")}${question.Question}`} auto={session.interview_mode !== "Text"} disabled={busy || remaining === 0} onSpeaking={setSpeaking} />

                            {session.interview_mode !== "Text" && (
                                <VoiceInput historySession={id} historyQuestion={question.Question_ID} key={question.Question_ID}
                                    onTranscript={setAnswer}
                                    disabled={busy || speaking || remaining === 0}
                                />
                            )}

                            <div className="editor"><p className="muted small-text">{session.interview_mode!=="Text"?"Live transcript / editable answer. Review before submitting.":"Compose your answer below."}</p>
                                <label htmlFor="answer" className="editor-label">Your answer</label>
                                <textarea
                                    id="answer"
                                    rows={10}
                                    maxLength={10000}
                                    placeholder="Type your answer here..."
                                    value={answer}
                                    disabled={busy}
                                    onChange={e => setAnswer(e.target.value)}
                                />
                                <div className="editor-foot">
                                    <span className="muted">{words} words</span>
                                    <button
                                        className="btn btn-lg"
                                        disabled={busy || !answer.trim() || remaining === 0}
                                        onClick={handleSubmit}
                                    >
                                        {evaluating
                                            ? <span className="spinner" aria-hidden="true" />
                                            : <Send size={18} />}
                                        {busy ? "Evaluating answer..." : "Submit answer"}
                                    </button>
                                </div>
                            </div>

                            {evaluating && (
                                <div className="evaluating" role="status">
                                    <span className="eval-dots" aria-hidden="true"><i /><i /><i /></span>
                                    <strong>Evaluating your answer</strong>
                                    <span className="muted">The first evaluation can take longer while models load.</span>
                                </div>
                            )}
                        </section>
                    )}
                </div>

                {showCamera && (
                    <aside className="live-side">
                        <Suspense fallback={
                            <div className="card skeleton-card" role="status" aria-label="Loading camera tools">
                                <Skeleton height={18} width="50%" />
                                <Skeleton height={180} />
                            </div>
                        }>
                            <CameraMonitor historySession={id} />
                        </Suspense>
                    </aside>
                )}
            </div>
        </>
    );
}
