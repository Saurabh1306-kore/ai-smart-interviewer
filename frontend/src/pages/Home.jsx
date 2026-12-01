import { SavedQuestions } from "../components/StudioTools";
import { Link } from "react-router-dom";
import {
    ArrowRight, BarChart3, Brain, Camera, Code, Cpu,
    Mic, Monitor, Play, Users
} from "lucide-react";
import { Icon, ROLES } from "../components/ui";

const ROLE_INFO = {
    "Python Developer": { Glyph: Code, text: "Language fundamentals, data structures and libraries." },
    "Java Developer": { Glyph: Code, text: "Object-oriented design, collections and the JVM." },
    "Software Engineer": { Glyph: Monitor, text: "Algorithms, system design and engineering practice." },
    "Data Analyst": { Glyph: BarChart3, text: "SQL, statistics and turning data into decisions." },
    "AI/ML Engineer": { Glyph: Brain, text: "Models, evaluation and machine learning workflows." },
    "Electronics Engineer": { Glyph: Cpu, text: "Circuits, signals and embedded systems." },
    "HR Interview": { Glyph: Users, text: "Behavioural and situational questions." }
};

const MODES = [
    {
        Glyph: Monitor,
        title: "Text",
        text: "Type each answer in a distraction-free editor and see the word count as you write."
    },
    {
        Glyph: Mic,
        title: "Voice",
        text: "Hear the question read aloud, then dictate your answer with browser speech recognition."
    },
    {
        Glyph: Camera,
        title: "Voice + Camera",
        text: "Add on-device face-position guidance. It never affects your answer score and no video leaves your browser."
    }
];

const STEPS = [
    { title: "Configure", text: "Choose a role, difficulty, topic, mode and either a question count or a time limit." },
    { title: "Answer", text: "Respond to each question by typing or speaking. Timed interviews finish automatically." },
    { title: "Get evaluated", text: "Machine learning scores relevance, checks keyword coverage and flags uncertain results." },
    { title: "Review", text: "Compare your answer with the reference, read your feedback and download a PDF report." }
];

const FEATURES = [
    { icon: "target", title: "Hybrid answer evaluation", text: "TF-IDF similarity, sentence embeddings, cosine similarity and keyword coverage feed the trained models." },
    { icon: "activity", title: "Adaptive difficulty", text: "Question difficulty adjusts to your estimated performance when the models agree." },
    { icon: "info", title: "Honest uncertainty", text: "When the classifier and the score estimate disagree, the answer is flagged for review instead of hidden." },
    { icon: "database", title: "Transparent diagnostics", text: "Inspect saved validation and test metrics for all nine ML methods on the ML Models page." }
];

function HeroPreview() {
    return (
        <div className="hero-preview" aria-hidden="true">
            <div className="hp-window">
                <div className="hp-bar"><i /><i /><i /><span>Live interview</span></div>
                <div className="hp-body">
                    <div className="hp-question">
                        <small>Question 3</small>
                        <div className="hp-line w90" />
                        <div className="hp-line w65" />
                    </div>
                    <div className="hp-answer">
                        <div className="hp-line w95" />
                        <div className="hp-line w80" />
                        <div className="hp-line w55" />
                    </div>
                    <div className="hp-wave">
                        {[30, 55, 40, 75, 50, 90, 60, 35, 70, 45, 80, 38, 58, 28].map((h, i) => (
                            <b key={i} style={{ height: `${h}%` }} />
                        ))}
                    </div>
                </div>
            </div>
            <div className="hp-float hp-float-score">
                <svg width="64" height="64" viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r="26" fill="none" strokeWidth="7" className="ring-track" />
                    <circle
                        cx="32" cy="32" r="26" fill="none" strokeWidth="7"
                        stroke="url(#hpgrad)" strokeLinecap="round"
                        strokeDasharray="163" strokeDashoffset="46"
                        transform="rotate(-90 32 32)"
                    />
                    <defs>
                        <linearGradient id="hpgrad" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#22d3ee" />
                            <stop offset="100%" stopColor="#8b5cf6" />
                        </linearGradient>
                    </defs>
                </svg>
                <span>Score estimate<br /><em>Illustration</em></span>
            </div>
            <div className="hp-float hp-float-chip">
                <Icon name="check" size={15} /> Keyword coverage
            </div>
        </div>
    );
}

export default function HomePage() {
    return (
        <>
            <section className="hero">
                <div className="hero-copy">
                    <span className="pill"><Icon name="zap" size={14} /> AI Smart Interviewer Pro · Career preparation</span>
                    <h1>
                        Prepare smarter.
                        <br />
                        <span className="grad-text">Perform better.</span>
                    </h1>
                    <p>
                        Role-specific mock interviews with adaptive questions, machine
                        learning evaluation and personalised feedback for technical and
                        HR rounds.
                    </p>
                    <div className="actions">
                        <Link className="btn btn-lg" to="/setup">
                            <Play size={18} /> Start mock interview
                        </Link>
                        <Link className="btn btn-lg secondary" to="/coach">Career coach</Link>
                        <Link className="btn btn-lg secondary" to="/coding">Coding studio</Link>
                        <Link className="btn btn-lg secondary" to="/rounds">Multi-round studio</Link>
                        <Link className="btn btn-lg secondary" to="/dashboard">
                            View dashboard
                        </Link>
                    </div>
                </div>
                <HeroPreview />
            </section>

            <section className="pro-workspace"><div className="section-head"><h2>Explore your workspace</h2><p className="muted">Choose a working module to continue your preparation.</p></div><div className="pro-module-grid">{[["/learning","Learning Center","Flashcards, daily goals and revision",Brain],["/assessments","Assessment Center","Technical, aptitude and coding practice",Brain],["/resume","Resume & Job Intelligence","Match skills and prepare for a target job",Brain],["/setup","Interview Studio","Adaptive technical and HR practice",Mic],["/dashboard","Performance Analytics","Review actual session metrics",BarChart3],["/history","Interview History","Review previous answers and reports",Monitor],["/models","ML Intelligence","Explore model diagnostics",Brain]].map(([to,title,description,Glyph])=><Link key={to} to={to} className="pro-module"><Glyph size={25}/><h3>{title}</h3><p>{description}</p><span>Open workspace <ArrowRight size={15}/></span></Link>)}</div><details className="pro-upcoming"><summary>Upcoming V4 modules</summary><p>Advanced reports. These modules are not available yet.</p></details></section>
            <section className="stat-strip" aria-label="Platform summary">
                {[
                    ["700", "interview questions"],
                    ["7", "job roles"],
                    ["9", "ML methods"],
                    ["3", "difficulty levels"]
                ].map(([value, label]) => (
                    <div key={label}>
                        <strong>{value}</strong>
                        <span>{label}</span>
                    </div>
                ))}
            </section>

            <section className="section">
                <div className="section-head">
                    <h2>Choose your career path</h2>
                    <p className="muted">Select a role to open the interview setup with it already chosen.</p>
                </div>
                <div className="role-grid">
                    {ROLES.map(role => {
                        const { Glyph, text } = ROLE_INFO[role];
                        return (
                            <Link
                                className="role-card"
                                key={role}
                                to={`/setup?role=${encodeURIComponent(role)}`}
                            >
                                <span className="role-icon"><Glyph size={22} /></span>
                                <h3>{role}</h3>
                                <p>{text}</p>
                                <span className="role-go">Practise <ArrowRight size={16} /></span>
                            </Link>
                        );
                    })}
                </div>
            </section>

            <section className="section">
                <div className="section-head">
                    <h2>Three ways to answer</h2>
                    <p className="muted">Pick the mode that matches the interview you are preparing for.</p>
                </div>
                <div className="mode-grid">
                    {MODES.map(({ Glyph, title, text }) => (
                        <div className="panel" key={title}>
                            <span className="role-icon"><Glyph size={22} /></span>
                            <h3>{title}</h3>
                            <p className="muted">{text}</p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="section-head">
                    <h2>How it works</h2>
                </div>
                <ol className="steps">
                    {STEPS.map((step, i) => (
                        <li key={step.title}>
                            <span className="step-no">{i + 1}</span>
                            <div>
                                <h3>{step.title}</h3>
                                <p className="muted">{step.text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="section">
                <div className="section-head">
                    <h2>Built on machine learning you can inspect</h2>
                    <p className="muted">
                        Scores are experimental estimates. The models were trained on a synthetic dataset and human validation is still pending.
                    </p>
                </div>
                <div className="feature-grid">
                    {FEATURES.map(f => (
                        <div className="feature" key={f.title}>
                            <span className="feature-icon"><Icon name={f.icon} size={20} /></span>
                            <div>
                                <h3>{f.title}</h3>
                                <p className="muted">{f.text}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="actions">
                    <Link className="btn secondary" to="/models">Explore ML models <ArrowRight size={16} /></Link>
                </div>
            </section>

            <footer className="site-footer">
                <div>
                    <strong>AI Smart Interviewer</strong>
                    <p className="muted">
                        AI-Powered Adaptive Mock Interview and Personalized Feedback System.
                        An academic machine learning project.
                    </p>
                </div>
                <nav aria-label="Footer">
                    <Link to="/setup">Start interview</Link>
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/history">History</Link>
                    <Link to="/models">ML models</Link>
                </nav>
            </footer>
        <SavedQuestions />
</>
    );
}