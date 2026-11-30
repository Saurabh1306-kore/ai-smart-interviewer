import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Mic, Monitor, Play } from "lucide-react";
import { DeviceCheck } from "../components/StudioTools";
import { getRoles, getTopics, startInterview } from "../services/api";
import { Alert, Icon, PageHeader, ROLES, Skeleton, errorMessage } from "../components/ui";

const DIFFICULTIES = [
    { value: "Beginner", level: 1, text: "Core concepts and definitions." },
    { value: "Intermediate", level: 2, text: "Applied problems and trade-offs." },
    { value: "Advanced", level: 3, text: "Depth, design and edge cases." }
];

const MODES = [
    { value: "Text", Glyph: Monitor, text: "Type your answers." },
    { value: "Voice", Glyph: Mic, text: "Question read aloud, answer by speech." },
    { value: "Voice + Camera", Glyph: Camera, text: "Voice plus face-position guidance." }
];

const MINUTES = [1, 5, 10, 15, 20, 30, 45, 60];

export default function InterviewSetup() {

    const navigate = useNavigate();

    const initialRole =
        new URLSearchParams(window.location.search)
            .get("role") || "Python Developer";

    const [personality,setPersonality]=useState("professional");
    const [experience, setExperience] = useState("practice");
    const [availableRoles, setRoles] = useState([]);
    const [topics, setTopics] = useState([]);
    const [topicsLoading, setTopicsLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const [form, setForm] = useState({
        candidate_name: "",
        job_role: initialRole,
        difficulty: "Beginner",
        topic: new URLSearchParams(window.location.search).get("topic") || "",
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
        setTopicsLoading(true);

        getTopics(form.job_role)
            .then(data => {
                if (active) {
                    setTopics(data.topics);
                    setForm(p => ({...p, topic: data.topics.includes(p.topic) ? p.topic : ""}));
                }
            })
            .catch(e => {
                if (active) setError(errorMessage(e));
            })
            .finally(() => {
                if (active) setTopicsLoading(false);
            });

        return () => { active = false; };
    }, [form.job_role]);

    const [step, setStep] = useState(0);
    const nameInvalid = !form.candidate_name.trim();
    const questionCount = Number(form.total_questions);
    const countInvalid = !form.duration_minutes && (
        !Number.isInteger(questionCount) || questionCount < 1 || questionCount > 50
    );

    async function handleStart(event) {
        event.preventDefault();
        setSubmitted(true);

        if (step !== 2) return;
        if (nameInvalid || countInvalid || topicsLoading) return;

        setBusy(true);
        setError("");

        try {
            const result = await startInterview({
                ...form,
                topic: form.topic || null,
                total_questions: Number(form.total_questions),
                duration_minutes: Number(form.duration_minutes) || null
            });

            navigate(`/interview/${result.session.session_id}?experience=${experience}&personality=${personality}`);

        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    const roleList = availableRoles.length ? availableRoles : ROLES;
    const formatLabel = form.duration_minutes
        ? `${form.duration_minutes} minute interview`
        : `${form.total_questions || "?"} questions`;

    return (
        <>
            <PageHeader
                title="Configure your interview"
                subtitle="Choose what to practise, then review the summary before you start."
            />

            <form className="setup-layout" onSubmit={handleStart} noValidate>
                <div className="setup-main"><div className="pro-steps" aria-label="Setup progress">{["Candidate & role","Interview settings","Review & launch"].map((label,i)=><button type="button" key={label} disabled={busy || i>step} aria-current={i===step?"step":undefined} onClick={()=>setStep(i)}><b>{i+1}</b>{label}</button>)}</div>

                    {error && <Alert tone="error" title="Could not complete the request">{error}</Alert>}
                    {step===1 && <section className="panel"><h2>Interviewer style</h2><label htmlFor="personality">Conversation style (does not change scoring)</label><select id="personality" value={personality} onChange={e=>setPersonality(e.target.value)}><option value="professional">Professional</option><option value="friendly">Friendly</option><option value="challenging">Challenging</option></select>{form.interview_mode!=="Text"&&<DeviceCheck camera={form.interview_mode==="Voice + Camera"}/>}</section>}

                    <section className="panel" hidden={step !== 0}>
                        <h2 className="panel-title">Candidate</h2>
                        <label htmlFor="candidate-name">Your name</label>
                        <input
                            id="candidate-name"
                            required
                            maxLength={100}
                            placeholder="Enter your name"
                            value={form.candidate_name}
                            onChange={e => update("candidate_name", e.target.value)}
                            aria-invalid={submitted && nameInvalid}
                        />
                        {submitted && nameInvalid && (
                            <p className="field-error">Enter your name to start the interview.</p>
                        )}
                    </section>

                    <section className="panel" hidden={step !== 0}>
                        <h2 className="panel-title">Job role</h2>
                        <div className="choice-grid roles" role="radiogroup" aria-label="Job role">
                            {roleList.map(role => (
                                <button
                                    type="button"
                                    key={role}
                                    role="radio"
                                    aria-checked={form.job_role === role}
                                    className={`choice ${form.job_role === role ? "selected" : ""}`}
                                    onClick={() => setForm(p => ({ ...p, job_role: role, topic: "" }))}
                                >
                                    <strong>{role}</strong>
                                </button>
                            ))}
                        </div>
                    </section>

                    <section className="panel" hidden={step !== 0}>
                        <h2 className="panel-title">Starting difficulty</h2>
                        <div className="choice-grid three" role="radiogroup" aria-label="Starting difficulty">
                            {DIFFICULTIES.map(d => (
                                <button
                                    type="button"
                                    key={d.value}
                                    role="radio"
                                    aria-checked={form.difficulty === d.value}
                                    className={`choice diff-${d.level} ${form.difficulty === d.value ? "selected" : ""}`}
                                    onClick={() => update("difficulty", d.value)}
                                >
                                    <span className="level-bars" aria-hidden="true">
                                        {[1, 2, 3].map(n => <i key={n} className={n <= d.level ? "on" : ""} />)}
                                    </span>
                                    <strong>{d.value}</strong>
                                    <small>{d.text}</small>
                                </button>
                            ))}
                        </div>
                    </section>

                    <section className="panel" hidden={step !== 0}>
                        <h2 className="panel-title">Topic</h2>
                        <div className="chip-wrap" role="radiogroup" aria-label="Interview topic">
                            <button
                                type="button"
                                role="radio"
                                aria-checked={form.topic === ""}
                                className={`chip ${form.topic === "" ? "selected" : ""}`}
                                onClick={() => update("topic", "")}
                            >
                                All topics
                            </button>
                            {topicsLoading && [90, 110, 80, 100].map((w, i) => (
                                <Skeleton key={i} height={36} width={w} radius={999} />
                            ))}
                            {topics.map(topic => (
                                <button
                                    type="button"
                                    key={topic}
                                    role="radio"
                                    aria-checked={form.topic === topic}
                                    className={`chip ${form.topic === topic ? "selected" : ""}`}
                                    onClick={() => update("topic", topic)}
                                >
                                    {topic}
                                </button>
                            ))}
                        </div>
                    </section>

                    <section className="panel" hidden={step !== 1}>
                        <h2 className="panel-title">Interview experience</h2>
                        <div className="choice-grid">
                            {[['practice','Practice','Immediate coaching after each answer'],['realistic','Realistic','Feedback only at the end']].map(([value,label,description]) => <button key={value} type="button" className={`choice ${experience === value ? 'selected' : ''}`} aria-pressed={experience === value} onClick={() => setExperience(value)}><strong>{label}</strong><small>{description}</small></button>)}
                        </div>
                        <h2 className="panel-title">Interview mode</h2>
                        <div className="choice-grid three" role="radiogroup" aria-label="Interview mode">
                            {MODES.map(({ value, Glyph, text }) => (
                                <button
                                    type="button"
                                    key={value}
                                    role="radio"
                                    aria-checked={form.interview_mode === value}
                                    className={`choice ${form.interview_mode === value ? "selected" : ""}`}
                                    onClick={() => update("interview_mode", value)}
                                >
                                    <span className="choice-icon"><Glyph size={20} /></span>
                                    <strong>{value}</strong>
                                    <small>{text}</small>
                                </button>
                            ))}
                        </div>
                    </section>

                    <section className="panel" hidden={step !== 1}>
                        <h2 className="panel-title">Interview format</h2>
                        <div className="segmented" role="radiogroup" aria-label="Interview format">
                            <button
                                type="button"
                                role="radio"
                                aria-checked={!form.duration_minutes}
                                className={!form.duration_minutes ? "selected" : ""}
                                onClick={() => update("duration_minutes", 0)}
                            >
                                Question-based
                            </button>
                            <button
                                type="button"
                                role="radio"
                                aria-checked={Boolean(form.duration_minutes)}
                                className={form.duration_minutes ? "selected" : ""}
                                onClick={() => update("duration_minutes", form.duration_minutes || 10)}
                            >
                                Time-based
                            </button>
                        </div>

                        {!form.duration_minutes ? (
                            <div className="format-body">
                                <label htmlFor="question-count">Number of questions (1 to 50)</label>
                                <input
                                    id="question-count"
                                    type="number"
                                    min="1"
                                    max="50"
                                    required
                                    value={form.total_questions}
                                    onChange={e => update("total_questions", e.target.value)}
                                    aria-invalid={submitted && countInvalid}
                                />
                                {submitted && countInvalid && (
                                    <p className="field-error">Enter a whole number from 1 to 50.</p>
                                )}
                            </div>
                        ) : (
                            <div className="format-body">
                                <span className="field-label">Duration</span>
                                <div className="chip-wrap" role="radiogroup" aria-label="Interview duration">
                                    {MINUTES.map(m => (
                                        <button
                                            type="button"
                                            key={m}
                                            role="radio"
                                            aria-checked={form.duration_minutes === m}
                                            className={`chip ${form.duration_minutes === m ? "selected" : ""}`}
                                            onClick={() => update("duration_minutes", m)}
                                        >
                                            {m} min
                                        </button>
                                    ))}
                                </div>
                                <p className="muted small-text">
                                    The server tracks the time. The interview ends automatically when it runs out.
                                </p>
                            </div>
                        )}
                    </section>

                    <section className="panel" hidden={step !== 1}>
                        <label className="switch-row" htmlFor="adaptive">
                            <span>
                                <strong>Adaptive difficulty</strong>
                                <small>
                                    Difficulty adjusts according to your estimated performance when the models agree.
                                </small>
                            </span>
                            <input
                                id="adaptive"
                                type="checkbox"
                                role="switch"
                                className="switch"
                                checked={form.adaptive_enabled}
                                onChange={e => update("adaptive_enabled", e.target.checked)}
                            />
                        </label>
                    </section>
                {step===2 && <section className="panel"><h2>Ready to launch?</h2><p>Review your settings in the summary. You can go back to change them before starting.</p></section>}<div className="actions pro-step-actions">{step>0 && <button type="button" className="btn secondary" disabled={busy} onClick={()=>setStep(s=>s-1)}>Back</button>}{step<2 && <button type="button" className="btn" disabled={busy || topicsLoading} onClick={()=>{setSubmitted(true);if(step===0&&nameInvalid)return;if(step===1&&countInvalid)return;setStep(s=>s+1);}}>Continue</button>}</div></div>

                <aside className="setup-summary">
                    <div className="panel summary-card">
                        <h2 className="panel-title">Summary</h2>
                        <dl>
                            <div><dt>Candidate</dt><dd>{form.candidate_name.trim() || "Not entered"}</dd></div>
                            <div><dt>Role</dt><dd>{form.job_role}</dd></div>
                            <div><dt>Difficulty</dt><dd>{form.difficulty}</dd></div>
                            <div><dt>Topic</dt><dd>{form.topic || "All topics"}</dd></div>
                            <div><dt>Experience</dt><dd>{experience}</dd></div><div><dt>Mode</dt><dd>{form.interview_mode}</dd></div>
                            <div><dt>Format</dt><dd>{formatLabel}</dd></div>
                            <div><dt>Adaptive</dt><dd>{form.adaptive_enabled ? "On" : "Off"}</dd></div>
                        </dl>
                        {form.interview_mode === "Voice + Camera" && (
                            <p className="muted small-text">
                                <Icon name="info" size={14} /> The camera and microphone need your browser permission. Camera guidance never changes your score.
                            </p>
                        )}
                        <button className="btn btn-lg btn-block" disabled={busy || step !== 2 || topicsLoading || nameInvalid || countInvalid}>
                            {busy ? <span className="spinner" aria-hidden="true" /> : <Play size={18} />}
                            {busy ? "Starting..." : "Start interview"}
                        </button>
                    </div>
                </aside>
            </form>
        </>
    );
}
