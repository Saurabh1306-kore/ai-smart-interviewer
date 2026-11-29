import { useEffect, useState } from "react";
import { Brain, CheckCircle } from "lucide-react";
import { Alert, Icon } from "./ui";

export default function LoginScreen({ password, setPassword, onSubmit, busy, error }) {
    const [visible, setVisible] = useState(false);
    const [slow, setSlow] = useState(false);

    // The free Render backend sleeps when idle; explain a slow first response.
    useEffect(() => {
        if (!busy) {
            setSlow(false);
            return undefined;
        }
        const timer = setTimeout(() => setSlow(true), 4000);
        return () => clearTimeout(timer);
    }, [busy]);

    const backendProblem = error && error !== "Incorrect demo password.";

    return (
        <main className="login-shell">
            <section className="login-aside" aria-label="About AI Smart Interviewer">
                <div className="login-brand">
                    <span className="logo-mark"><Brain size={24} /></span>
                    <strong>AI Smart Interviewer</strong>
                </div>

                <div className="login-pitch">
                    <h1>Mock interviews that score your answers and explain why.</h1>
                    <p>
                        Practise technical and HR questions by typing, speaking or
                        speaking on camera. Each answer is evaluated with
                        machine learning and returned with a reference answer and
                        concrete suggestions.
                    </p>
                    <ul className="login-points">
                        <li><CheckCircle size={18} /> 700 questions across seven job roles</li>
                        <li><CheckCircle size={18} /> Adaptive difficulty that follows your performance</li>
                        <li><CheckCircle size={18} /> Downloadable PDF report for every interview</li>
                    </ul>
                </div>

                <p className="login-note">
                    Academic prototype. Scores are experimental estimates trained
                    on synthetic data.
                </p>
            </section>

            <section className="login-panel">
                <form
                    className="login-card"
                    onSubmit={onSubmit}
                    aria-busy={busy}
                >
                    <span className="login-lock"><Icon name="lock" size={22} /></span>
                    <h2>Open the demo</h2>
                    <p className="muted">
                        Enter the demo access password provided for the practical examination.
                    </p>

                    <label htmlFor="demo-password">Demo password</label>
                    <div className="input-with-action">
                        <input
                            id="demo-password"
                            type={visible ? "text" : "password"}
                            required
                            autoFocus
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            autoComplete="current-password"
                            aria-invalid={Boolean(error)}
                        />
                        <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setVisible(v => !v)}
                            aria-label={visible ? "Hide password" : "Show password"}
                            aria-pressed={visible}
                        >
                            <Icon name={visible ? "eyeoff" : "eye"} size={18} />
                        </button>
                    </div>

                    {error && (
                        <Alert tone="error" title={error}>
                            {error === "Incorrect demo password."
                                ? "Check the password and try again. It is case-sensitive."
                                : "The free hosting plan puts the server to sleep when idle. Wait about a minute, then try again."}
                        </Alert>
                    )}

                    {busy && slow && !error && (
                        <Alert tone="info" title="Waking up the server">
                            The first request after a quiet period can take up to a minute on free hosting. Keep this page open.
                        </Alert>
                    )}

                    <button className="btn btn-lg btn-block" disabled={busy}>
                        {busy ? <span className="spinner" aria-hidden="true" /> : null}
                        {busy ? "Connecting..." : backendProblem ? "Try again" : "Open demo"}
                    </button>
                </form>
            </section>
        </main>
    );
}
