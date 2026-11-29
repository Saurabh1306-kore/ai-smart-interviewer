import { downloadInterviewReport, verifyDemoAccess } from "./services/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import AdvancedDashboard from "./pages/Dashboard";
import MLDiagnostics from "./pages/MLDiagnostics";
import VoiceInput from "./components/VoiceInput";
import CameraMonitor from "./components/CameraMonitor";

import {
    speakQuestion,
    stopSpeaking
} from "./services/speech";
import { useEffect, useState } from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    NavLink,
    Link,
    useNavigate,
    useParams
} from "react-router-dom";

import {
    Brain, Home, Mic, History,
    BarChart3, ArrowRight, Play,
    CheckCircle, Code, Cpu, Users,
    Monitor, Send, Flag, Volume2
} from "lucide-react";

import {
    getRoles,
    getTopics,
    startInterview,
    submitAnswer,
    getSession,
    finishInterview,
    getResults,
    getHistory,
    getDashboardStats
} from "./services/api";

const roles = [
    "Python Developer",
    "Java Developer",
    "Software Engineer",
    "Data Analyst",
    "AI/ML Engineer",
    "Electronics Engineer",
    "HR Interview"
];

function errorMessage(error) {
    const detail = error.response?.data?.detail;
    return typeof detail === "string"
        ? detail
        : "Request failed. Check the backend connection and inputs.";
}


// ==========================================
// 1. WEBSITE NAVIGATION
// ==========================================

function Layout({ children }) {
    return (
        <div className="app-layout">

            <aside className="sidebar">
                <div className="brand">
                    <Brain size={32} />
                    <div>
                        <strong>AI Smart Interviewer</strong>
                        <small>Career preparation platform</small>
                    </div>
                </div>

                <nav>
                    <NavLink to="/" end>
                        <Home size={19} /> Home
                    </NavLink>

                    <NavLink to="/setup">
                        <Mic size={19} /> Start Interview
                    </NavLink>

                    <NavLink to="/dashboard">
                        <BarChart3 size={19} /> Dashboard
                    </NavLink>

                    <NavLink to="/history">
                        <History size={19} /> History
                    </NavLink>

                    <NavLink to="/models">
                        <Brain size={19} /> ML Models
                    </NavLink>
                </nav>

                <div className="sidebar-footer">
                    AI-Powered Adaptive Mock Interview
                    and Personalized Feedback System
                </div>
            </aside>

            <main className="main-content">
                {children}
            </main>

        </div>
    );
}


// ==========================================
// 2. HOME PAGE
// ==========================================

function HomePage() {

    const icons = [
        Code, Code, Monitor,
        BarChart3, Brain, Cpu, Users
    ];

    return (
        <>
            <section className="hero">
                <span className="eyebrow">
                    AI-POWERED INTERVIEW PREPARATION
                </span>

                <h1>
                    Practice smarter.
                    <br />
                    <span>Interview better.</span>
                </h1>

                <p>
                    Prepare for technical and HR interviews
                    with adaptive questions, machine learning
                    evaluation and personalized feedback.
                </p>

                <div className="actions">
                    <Link className="btn" to="/setup">
                        <Play size={18} />
                        Start Mock Interview
                    </Link>

                    <Link className="btn secondary"
                          to="/dashboard">
                        View Dashboard
                    </Link>
                </div>
            </section>

            <div className="stats-grid">
                {[
                    ["700", "Interview Questions"],
                    ["7", "Career Roles"],
                    ["9", "ML Methods"],
                    ["3", "Difficulty Levels"]
                ].map(([value, label]) => (
                    <div className="stat" key={label}>
                        <span>{label}</span>
                        <h3>{value}</h3>
                    </div>
                ))}
            </div>

            <h2 className="section-title">
                Choose your career path
            </h2>

            <div className="role-grid">
                {roles.map((role, i) => {
                    const Icon = icons[i];

                    return (
                        <Link
                            className="career-card"
                            key={role}
                            to={`/setup?role=${encodeURIComponent(role)}`}
                        >
                            <Icon size={30} />
                            <h3>{role}</h3>
                            <p>Practice role-specific questions</p>
                            <ArrowRight size={18} />
                        </Link>
                    );
                })}
            </div>
        </>
    );
}


// ==========================================
// 3. INTERVIEW SETUP
// ==========================================

function InterviewSetup() {

    const navigate = useNavigate();

    const initialRole =
        new URLSearchParams(window.location.search)
            .get("role") || "Python Developer";

    const [availableRoles, setRoles] = useState([]);
    const [topics, setTopics] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const [form, setForm] = useState({
        candidate_name: "",
        job_role: initialRole,
        difficulty: "Beginner",
        topic: "",
        interview_mode: "Text",
        total_questions: 5,
        duration_minutes: 0,
        adaptive_enabled: true
    });

    function update(key, value) {
        setForm(previous => ({
            ...previous,
            [key]: value
        }));
    }

    useEffect(() => {
        getRoles()
            .then(data => setRoles(data.roles))
            .catch(e => setError(errorMessage(e)));
    }, []);

    useEffect(() => {
        let active = true;
        setTopics([]);

        getTopics(form.job_role)
            .then(data => {
                if (active) setTopics(data.topics);
            })
            .catch(e => {
                if (active) setError(errorMessage(e));
            });

        return () => { active = false; };
    }, [form.job_role]);

    async function handleStart(event) {
        event.preventDefault();

        setBusy(true);
        setError("");

        try {
            const result = await startInterview({
                ...form,
                topic: form.topic || null,
                total_questions: Number(form.total_questions),
                duration_minutes: Number(form.duration_minutes) || null
            });

            navigate(
                `/interview/${result.session.session_id}`
            );

        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <h1>Configure your interview</h1>
            <p className="muted">
                Customize your mock interview experience.
            </p>

            <form className="card setup-form"
                  onSubmit={handleStart}>

                {error && <div className="error">{error}</div>}

                <div className="form-grid">

                    <label>
                        Candidate Name
                        <input
                            required
                            maxLength={100}
                            placeholder="Enter your name"
                            value={form.candidate_name}
                            onChange={e =>
                                update("candidate_name", e.target.value)
                            }
                        />
                    </label>

                    <label>
                        Job Role
                        <select
                            value={form.job_role}
                            onChange={e => setForm(p => ({
                                ...p,
                                job_role: e.target.value,
                                topic: ""
                            }))}
                        >
                            {(availableRoles.length
                                ? availableRoles : roles
                            ).map(role => (
                                <option key={role}>{role}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Starting Difficulty
                        <select
                            value={form.difficulty}
                            onChange={e =>
                                update("difficulty", e.target.value)
                            }
                        >
                            <option>Beginner</option>
                            <option>Intermediate</option>
                            <option>Advanced</option>
                        </select>
                    </label>

                    <label>
                        Interview Topic
                        <select
                            value={form.topic}
                            onChange={e =>
                                update("topic", e.target.value)
                            }
                        >
                            <option value="">All Topics</option>
                            {topics.map(topic => (
                                <option key={topic}>{topic}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Interview Mode
                        <select
                            value={form.interview_mode}
                            onChange={e =>
                                update("interview_mode", e.target.value)
                            }
                        >
                            <option>Text</option>
                            <option>Voice</option>
                            <option>Voice + Camera</option>
                        </select>
                        <small>
                            Text, Voice and Voice + Camera modes are available.
                        </small>
                    </label>

                    <label>
                        Interview Format
                        <select value={form.duration_minutes}
                            onChange={e => update("duration_minutes", Number(e.target.value))}>
                            <option value={0}>Question-based interview</option>
                            {[1,5,10,15,20,30,45,60].map(m => (
                                <option key={m} value={m}>{m} minute interview</option>
                            ))}
                        </select>
                    </label>
                    {!form.duration_minutes && <label>
                        Number of Questions
                        <input
                            type="number"
                            min="1"
                            max="50"
                            required
                            value={form.total_questions}
                            onChange={e =>
                                update("total_questions", e.target.value)
                            }
                        />
                    </label>}

                </div>

                <label className="check-label">
                    <input
                        type="checkbox"
                        checked={form.adaptive_enabled}
                        onChange={e =>
                            update("adaptive_enabled", e.target.checked)
                        }
                    />
                    Enable Adaptive Difficulty
                </label>

                <p className="muted">
                    Difficulty adjusts according to your
                    estimated performance when the models agree.
                </p>

                <button className="btn"
                        disabled={busy}>
                    <Play size={18} />
                    {busy ? "Starting..." : "Start Interview"}
                </button>

            </form>
        </>
    );
}


// ==========================================
// 4. LIVE INTERVIEW PAGE
// ==========================================

function LiveInterview() {

    const { id } = useParams();
    const navigate = useNavigate();

    const [session, setSession] = useState(null);
    const [question, setQuestion] = useState(null);
    const [answer, setAnswer] = useState("");
    const [feedback, setFeedback] = useState(null);
    const [remaining, setRemaining] = useState(null);
    const [clockOffset, setClockOffset] = useState(0);
    const [busy, setBusy] = useState(false);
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
            if (data.session.status === "Completed") navigate(`/results/${id}`, {replace:true});
        }).catch(e => { if (active) setError(errorMessage(e)); });
        check();
        const timer = setInterval(check, 2000);
        return () => { active = false; clearInterval(timer); };
    }, [remaining, busy, session?.status, id, navigate]);

    // Automatically read each new question in Voice mode.
    useEffect(() => {
        if (
            session &&
            question &&
            !feedback &&
            session.interview_mode !== "Text"
        ) {
            speakQuestion(question.Question);
        }

        return () => stopSpeaking();

    }, [question, feedback, session?.interview_mode]);

    async function handleSubmit() {

        if (!answer.trim() || !question || busy || remaining === 0) return;

        setBusy(true);
        setError("");

        try {
            const result = await submitAnswer(id, {
                question_id: question.Question_ID,
                candidate_answer: answer
            });

            setSession(result.session);
            setFeedback(result);
            setQuestion(result.next_question);
            setAnswer("");

        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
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
        return <div className="card">
            {error || "Loading interview..."}
        </div>;
    }

    const progress =
        session.answered_questions /
        session.total_questions * 100;

    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Live Interview</h1>
                    <p className="muted">
                        {session.job_role} · {session.candidate_name}
                    </p>
                </div>

                <button
                    className="btn danger"
                    onClick={handleFinish}
                    disabled={busy}
                >
                    <Flag size={17} /> Finish
                </button>
            </div>

            {session.deadline_at && session.status === "In Progress" && (
                <div className="card timer-card" style={{borderColor: remaining !== null && remaining <= 60 ? "#ef4444" : "#7365ed"}}>
                    <div className="page-heading">
                        <strong>Time Remaining</strong>
                        <strong style={{fontSize: "1.6rem", fontVariantNumeric: "tabular-nums"}}>
                            {remaining === null ? "--:--" : `${String(Math.floor(remaining / 60)).padStart(2,"0")}:${String(remaining % 60).padStart(2,"0")}`}
                        </strong>
                    </div>
                    <p className="muted">{remaining === 0 ? "Time expired. Finalizing interview..." : "The interview ends automatically when time runs out."}</p>
                </div>
            )}
            <div className="card">
                <div className="page-heading">
                    <strong>Interview Progress</strong>
                    <span>
                        {session.answered_questions}{session.duration_minutes ? " answered" : `/${session.total_questions}`}
                    </span>
                </div>

                <div className="progress-track">
                    <div style={{ width: `${progress}%` }} />
                </div>
            </div>

            {error && <div className="error">{error}</div>}

            <div className={`live-workspace ${session.interview_mode === "Voice + Camera" && session.status === "In Progress" ? "with-camera" : ""}`}>
            {session.interview_mode === "Voice + Camera" &&
             session.status === "In Progress" && (
                <CameraMonitor />
            )}

            <div className="live-main">
            {feedback ? (
                <div className="card">
                    <h2>Answer Evaluation</h2>

                    <div className="stats-grid">
                        <div className="stat">
                            <span>Estimated Score</span>
                            <h3>
                                {feedback.evaluation.predicted_score}/100
                            </h3>
                        </div>

                        <div className="stat">
                            <span>Model Prediction</span>
                            <h3 className="small-value">
                                {feedback.evaluation.predicted_label}
                            </h3>
                        </div>

                        <div className="stat">
                            <span>Keyword Coverage</span>
                            <h3>
                                {feedback.evaluation.keyword_coverage}%
                            </h3>
                        </div>
                    </div>

                    {feedback.evaluation.review_required && (
                        <p className="warning">
                            This evaluation is uncertain.
                            Review the reference answer.
                        </p>
                    )}

                    <h3>Reference Answer</h3>
                    <p>{feedback.reference_answer}</p>

                    <h3>Personalized Feedback</h3>

                    <ul>
                        {feedback.personalized_feedback.suggestions
                            .map((text, i) => (
                                <li key={i}>{text}</li>
                            ))}
                    </ul>

                    <button className="btn"
                        onClick={() => {
                            if (session.status === "Completed") {
                                navigate(`/results/${id}`);
                            } else {
                                setFeedback(null);
                            }
                        }}
                    >
                        {session.status === "Completed"
                            ? "View Final Results"
                            : "Next Question"}
                        <ArrowRight size={18} />
                    </button>
                </div>
            ) : question && (
                <div className="card question-card">

                    <div className="actions">
                        <span className="tag">
                            {question.Difficulty}
                        </span>
                        <span className="tag">
                            {question.Topic}
                        </span>
                    </div>

                    <h2>
                        Question {session.answered_questions + 1}
                    </h2>

                    <h3>{question.Question}</h3>

                    <button
                        type="button"
                        className="btn secondary"
                        disabled={busy}
                        onClick={() => speakQuestion(question.Question)}
                    >
                        <Volume2 size={18} />
                        Read Question
                    </button>

                    {session.interview_mode !== "Text" && (
                        <VoiceInput
                            onTranscript={setAnswer}
                            disabled={busy}
                        />
                    )}

                    <textarea
                        rows={8}
                        maxLength={10000}
                        placeholder="Type your answer here..."
                        value={answer}
                        disabled={busy}
                        onChange={e => setAnswer(e.target.value)}
                    />

                    <p className="muted">
                        {answer.trim().split(/\s+/)
                            .filter(Boolean).length} words
                    </p>

                    <button
                        className="btn"
                        disabled={busy || !answer.trim() || remaining === 0}
                        onClick={handleSubmit}
                    >
                        <Send size={18} />
                        {busy ? "Evaluating answer..." : "Submit Answer"}
                    </button>

                </div>
            )}
            </div>
            </div>
        </>
    );
}


// ==========================================
// 5. FINAL RESULTS PAGE
// ==========================================

function ResultsPage() {

    const { id } = useParams();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [downloading, setDownloading] = useState(false);
    async function download() {
        setDownloading(true); setError("");
        try { await downloadInterviewReport(id); }
        catch { setError("PDF download failed. Check the backend and interview status."); }
        finally { setDownloading(false); }
    }

    useEffect(() => {
        getResults(id)
            .then(setData)
            .catch(e => setError(errorMessage(e)));
    }, [id]);

    if (!data) return <div className="card">
        {error || "Loading results..."}
    </div>;

    return (
        <>
            <div className="page-heading"><h1>Interview Results</h1>
            <button className="btn" disabled={downloading || data.session.status !== "Completed"} onClick={download}>{downloading ? "Generating PDF..." : "Download PDF Report"}</button></div>
            {error && <div className="error">{error}</div>}
            <p className="muted">
                {data.session.candidate_name} ·
                {" "}{data.session.job_role}
            </p>

            <div className="stats-grid">
                {[
                    ["Estimated Average", data.session.average_score + "%"],
                    ["Answered", data.session.answered_questions],
                    ["Relevant", data.label_distribution.Relevant],
                    ["Needs Review", data.answers_requiring_review]
                ].map(([label, value]) => (
                    <div className="stat" key={label}>
                        <span>{label}</span>
                        <h3>{value}</h3>
                    </div>
                ))}
            </div>

            <div className="card">
                <h2>Topic Performance</h2>

                {data.topic_performance.map(topic => (
                    <div className="topic-result" key={topic.topic}>
                        <div className="page-heading">
                            <span>{topic.topic}</span>
                            <strong>{topic.average_score}%</strong>
                        </div>

                        <div className="progress-track">
                            <div style={{
                                width: `${topic.average_score}%`
                            }} />
                        </div>
                    </div>
                ))}
            </div>

            <div className="card"><h2>Answer Classification</h2>
            <div style={{width:"100%",height:240}}><ResponsiveContainer><BarChart data={Object.entries(data.label_distribution).map(([label,count])=>({label,count}))}><XAxis dataKey="label" tick={{fill:"#aab5cb",fontSize:11}}/><YAxis allowDecimals={false} tick={{fill:"#aab5cb"}}/><Tooltip/><Bar dataKey="count" fill="#818cf8"/></BarChart></ResponsiveContainer></div></div>
            <h2>Detailed Answer Review</h2>

            {data.answers.map((item, i) => (
                <details className="card" key={item.question_id}>
                    <summary>
                        Q{i + 1}. {item.question}
                        {" — "}{item.predicted_score}/100
                    </summary>

                    <p><strong>Your Answer:</strong></p>
                    <p>{item.candidate_answer}</p>

                    <p><strong>Reference Answer:</strong></p>
                    <p>{item.reference_answer}</p>

                    <p>
                        Model Prediction: {item.predicted_label}
                    </p>

                    {item.review_required && (
                        <p className="warning">
                            Evaluation needs review.
                        </p>
                    )}

                    <ul>
                        {item.feedback.suggestions.map((text, j) => (
                            <li key={j}>{text}</li>
                        ))}
                    </ul>
                </details>
            ))}

            <p className="muted">{data.evaluation_notice}</p>

            <div className="actions">
                <Link className="btn" to="/setup">
                    Practice Again
                </Link>

                <Link className="btn secondary" to="/dashboard">
                    Dashboard
                </Link>
            </div>
        </>
    );
}


// ==========================================
// 6. PERFORMANCE DASHBOARD
// ==========================================

function DashboardPage() {

    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        getDashboardStats()
            .then(setStats)
            .catch(e => setError(errorMessage(e)));
    }, []);

    if (!stats) return <div className="card">
        {error || "Loading dashboard..."}
    </div>;

    return (
        <>
            <h1>Performance Dashboard</h1>
            <p className="muted">
                Track your interview practice and progress.
            </p>

            <div className="stats-grid">
                {[
                    ["Total Interviews", stats.total_interviews],
                    ["Completed", stats.completed_interviews],
                    ["Active", stats.active_interviews],
                    ["Total Answers", stats.total_answers],
                    ["Estimated Average", stats.average_score + "%"],
                    ["Highest Estimated Score", stats.highest_score + "%"],
                    ["Needs Review", stats.answers_requiring_review]
                ].map(([label, value]) => (
                    <div className="stat" key={label}>
                        <span>{label}</span>
                        <h3>{value}</h3>
                    </div>
                ))}
            </div>

            <div className="card">
                <h2>Interview Distribution by Role</h2>

                {Object.entries(stats.role_distribution)
                    .map(([role, count]) => (
                        <div className="topic-result" key={role}>
                            <div className="page-heading">
                                <span>{role}</span>
                                <strong>{count}</strong>
                            </div>

                            <div className="progress-track">
                                <div style={{
                                    width: `${count /
                                        Math.max(stats.total_interviews, 1)
                                        * 100}%`
                                }} />
                            </div>
                        </div>
                    ))}
            </div>

            <p className="muted">
                Includes all local practice sessions and test data.
                Scores are experimental ML estimates.
            </p>
        </>
    );
}


// ==========================================
// 7. INTERVIEW HISTORY
// ==========================================

function HistoryPage() {

    const [sessions, setSessions] = useState([]);
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [status, setStatus] = useState("");
    const filtered = sessions.filter(s => (!role || s.job_role === role) && (!status || s.status === status) && `${s.candidate_name} ${s.job_role} ${s.session_id}`.toLowerCase().includes(search.toLowerCase()));
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getHistory()
            .then(data => setSessions(data.sessions))
            .catch(e => setError(errorMessage(e)))
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <h1>Interview History</h1>

            {error && <div className="error">{error}</div>}

            {loading && <p>Loading history...</p>}

            {!loading && !error && sessions.length === 0 && (
                <p>No interviews yet.</p>
            )}

            <div className="card history-filters">
                <label>Search<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name, role or session ID" /></label>
                <label>Role<select value={role} onChange={e=>setRole(e.target.value)}><option value="">All roles</option>{roles.map(r=><option key={r}>{r}</option>)}</select></label>
                <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option>Completed</option><option>In Progress</option></select></label>
            </div>
            {!loading && sessions.length > 0 && !filtered.length && <p>No matching interviews.</p>}
            {filtered.map(session => (
                <div className="card" key={session.session_id}>

                    <div className="page-heading">
                        <h3>{session.job_role}</h3>
                        <span className="tag">{session.status}</span>
                    </div>

                    <p>{session.candidate_name}</p>

                    <p className="muted">
                        {session.answered_questions}/
                        {session.total_questions} answers ·
                        {" "}Estimated score: {session.average_score}%
                    </p>

                    <Link className="btn secondary"
                        to={session.status === "Completed"
                            ? `/results/${session.session_id}`
                            : `/interview/${session.session_id}`}
                    >
                        {session.status === "Completed"
                            ? "View Results"
                            : "Resume Interview"}
                    </Link>
                </div>
            ))}
        </>
    );
}


// ==========================================
// 8. ML ALGORITHMS PAGE
// ==========================================

function ModelsPage() {

    const models = [
        ["Logistic Regression", "Answer classification"],
        ["Naive Bayes", "Probabilistic classification"],
        ["KNN", "Nearest-neighbour classification"],
        ["SVM", "Answer classification"],
        ["Decision Tree", "Rule-based classification"],
        ["Multiple Linear Regression", "Estimated score prediction"],
        ["K-Means", "Response clustering"],
        ["PCA", "Dimensionality reduction"],
        ["Voting Ensemble", "Combined classifier prediction"]
    ];

    return (
        <>
            <h1>Machine Learning Models</h1>

            <p className="muted">
                Nine ML methods implemented in our project notebook.
            </p>

            <div className="role-grid">
                {models.map(([name, purpose]) => (
                    <div className="career-card" key={name}>
                        <Brain size={28} />
                        <h3>{name}</h3>
                        <p>{purpose}</p>
                        <span className="tag">
                            Implemented
                        </span>
                    </div>
                ))}
            </div>

            <div className="card section-title">
                <h2>NLP and Hybrid Evaluation</h2>
                <p>Sentence Transformers</p>
                <p>TF-IDF Vectorization</p>
                <p>Cosine Similarity</p>
                <p>Keyword Coverage</p>
                <p>Model Consistency Checking</p>
            </div>

            <p className="muted">
                Detailed training metrics will be connected later.
                Human validation is pending.
            </p>
        </>
    );
}


// ==========================================
// 9. APPLICATION ROUTING
// ==========================================

function DemoGate({children}) {
    const [allowed, setAllowed] = useState(import.meta.env.VITE_DEMO_PROTECTED !== "true");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    async function verify(value) {
        setBusy(true); setError("");
        sessionStorage.setItem("interviewer_demo_password", value);
        try { await verifyDemoAccess(); setAllowed(true); }
        catch (e) { sessionStorage.removeItem("interviewer_demo_password"); setError(e.response?.status === 401 ? "Incorrect demo password." : "Backend unavailable. Please retry after startup."); }
        finally { setBusy(false); }
    }
    useEffect(() => {
        if (import.meta.env.VITE_DEMO_PROTECTED === "true") {
            const saved = sessionStorage.getItem("interviewer_demo_password");
            if (saved) verify(saved);
        }
    }, []);
    if (allowed) return children;
    return <main style={{maxWidth:460, margin:"10vh auto", padding:24}}>
        <form className="card" onSubmit={e => {e.preventDefault(); verify(password);}}>
            <h1>AI Smart Interviewer</h1><p>Enter the practical demo access password.</p>
            <input type="password" required value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" />
            {error && <p className="error">{error}</p>}
            <button className="btn" disabled={busy}>{busy ? "Connecting..." : "Open Demo"}</button>
        </form></main>;
}

export default function App() {
    return <DemoGate><InterviewApplication /></DemoGate>;
}

function InterviewApplication() {

    return (
        <BrowserRouter>
            <Layout>
                <Routes>
                    <Route path="/" element={<HomePage />} />

                    <Route path="/setup"
                        element={<InterviewSetup />} />

                    <Route path="/interview/:id"
                        element={<LiveInterview />} />

                    <Route path="/results/:id"
                        element={<ResultsPage />} />

                    <Route path="/dashboard"
                        element={<AdvancedDashboard />} />

                    <Route path="/history"
                        element={<HistoryPage />} />

                    <Route path="/models"
                        element={<MLDiagnostics />} />

                    <Route path="*" element={<HomePage />} />
                </Routes>
            </Layout>
        </BrowserRouter>
    );
}
