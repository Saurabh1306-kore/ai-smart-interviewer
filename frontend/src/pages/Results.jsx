import ConversationPanel from "../components/ConversationPanel";
import InterviewIntelligence from "../components/InterviewIntelligence";
import { useEffect, useState } from "react";
import { SessionPerformance } from "../components/PerformanceInsights";
import StarCoaching from "../components/StarCoaching";
import CoachingPanel, { EvaluationExplanation } from "../components/CoachingPanel";
import { Link, useParams } from "react-router-dom";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Play } from "lucide-react";
import { downloadInterviewReport, getResults } from "../services/api";
import {
    Alert, Badge, EmptyState, Icon, MeterBar, PageHeader, PageSkeleton,
    ScoreRing, Stat, errorMessage, labelTone
} from "../components/ui";

const LABEL_COLORS = {
    Relevant: "#34d399",
    "Partially Relevant": "#fbbf24",
    Irrelevant: "#f87171"
};

const tooltipStyle = {
    contentStyle: {
        background: "var(--surface-2)",
        border: "1px solid var(--border-strong)",
        borderRadius: 10,
        color: "var(--text)"
    },
    itemStyle: { color: "var(--text)" },
    labelStyle: { color: "var(--text)" },
    cursor: { fill: "var(--hover)" }
};

function keywordList(item, key) {
    const fromItem = item?.[key];
    const fromFeedback = item?.feedback?.[key];
    const list = Array.isArray(fromItem) ? fromItem : Array.isArray(fromFeedback) ? fromFeedback : [];
    return list.filter(x => typeof x === "string");
}

export default function ResultsPage() {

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

    if (!data) {
        return error
            ? <Alert tone="error" title="Could not load results">{error}</Alert>
            : <PageSkeleton cards={4} />;
    }

    const completed = data.session.status === "Completed";
    const distribution = Object.entries(data.label_distribution)
        .map(([label, count]) => ({ label, count }));

    return (
        <>
            <PageHeader
                title="Interview results"
                subtitle={`${data.session.candidate_name} \u00b7 ${data.session.job_role}`}
                actions={
                    <>
                        <button className="btn" disabled={downloading || !completed} onClick={download}>
                            {downloading ? <span className="spinner" aria-hidden="true" /> : <Icon name="download" size={18} />}
                            {downloading ? "Generating PDF..." : "Download PDF report"}
                        </button>
                        <Link className="btn secondary" to="/setup">
                            <Play size={17} /> Practice again
                        </Link>
                    </>
                }
            />

            {error && <Alert tone="error" title="Something went wrong">{error}</Alert>}

            {data.answers_requiring_review > 0 && (
                <Alert tone="warn" title={`${data.answers_requiring_review} answer${data.answers_requiring_review === 1 ? "" : "s"} flagged for review`}>
                    The classifier and the score estimate disagreed on these answers, or confidence was low. Compare them with the reference answers below. Human validation of the scoring is still pending.
                </Alert>
            )}

            <SessionPerformance data={data} id={id} />
            <InterviewIntelligence data={data} />
            {completed && <ConversationPanel data={data} />}
            <section className="results-hero">
                <div className="panel results-score">
                    <ScoreRing
                        value={data.session.average_score}
                        display={`${data.session.average_score}%`}
                        caption="estimated average"
                        size={176}
                        stroke={14}
                    />
                    <p className="muted small-text">
                        Experimental estimate from a model trained on synthetic data. Not a hiring recommendation.
                    </p>
                </div>

                <div className="results-stats">
                    <Stat label="Answered" value={data.session.answered_questions} />
                    <Stat label="Relevant answers" value={data.label_distribution.Relevant ?? 0} tone="success" />
                    <Stat label="Needs review" value={data.answers_requiring_review} tone={data.answers_requiring_review ? "warn" : "default"} />
                    <Stat label="Status" value={data.session.status} small />
                </div>
            </section>

            <div className="two-col">
                <section className="panel">
                    <h2 className="panel-title">Answer classification</h2>
                    {distribution.length ? (
                        <div className="chart-box">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={distribution} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                                    <XAxis dataKey="label" tick={{ fill: "var(--muted)", fontSize: 12 }} stroke="var(--border-strong)" />
                                    <YAxis allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 12 }} stroke="var(--border-strong)" />
                                    <Tooltip {...tooltipStyle} />
                                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                                        {distribution.map(x => (
                                            <Cell key={x.label} fill={LABEL_COLORS[x.label] || "#818cf8"} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <EmptyState title="No classified answers" text="Answer at least one question to see the classification." />
                    )}
                </section>

                <section className="panel">
                    <h2 className="panel-title">Topic performance</h2>
                    {data.topic_performance.length ? (
                        <div className="topic-list">
                            {data.topic_performance.map(topic => (
                                <MeterBar
                                    key={topic.topic}
                                    label={topic.topic}
                                    trailing={`${topic.average_score}%`}
                                    value={topic.average_score}
                                />
                            ))}
                        </div>
                    ) : (
                        <EmptyState title="No topic data" text="Topic scores appear after answers are evaluated." />
                    )}
                </section>
            </div>

            {completed && <section className="panel"><h2>Interview complete</h2><p>Thank you for completing your practice session. Review your feedback and plan your next practice.</p><button className="btn secondary" onClick={()=>{if(window.speechSynthesis && window.SpeechSynthesisUtterance){window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance("Thank you for completing your interview. Review your feedback and keep practising."));}}}>Play closing remarks</button></section>}
            <CoachingPanel key={id} data={data} />
            <section className="section tight">
                <div className="section-head">
                    <h2>Detailed answer review</h2>
                    <p className="muted">Open a question to compare your answer with the reference answer.</p>
                </div>

                {data.answers.length === 0 && (
                    <EmptyState title="No answers submitted" text="This interview has no answers to review." to="/setup" cta="Start a new interview" />
                )}

                <div className="review-list">
                    {data.answers.map((item, i) => {
                        const matched = keywordList(item, "matched_keywords");
                        const missing = keywordList(item, "missing_keywords");
                        const coverage = item.keyword_coverage ?? item.feedback?.keyword_coverage;
                        return (
                            <details className="review" key={item.question_id}>
                                <summary>
                                    <span className="review-q">
                                        <b>Q{i + 1}</b> {item.question}
                                    </span>
                                    <span className="review-meta">
                                        {item.review_required && (
                                            <span className="flag" title="Evaluation needs review">
                                                <AlertTriangle size={16} />
                                            </span>
                                        )}
                                        <Badge tone={labelTone(item.predicted_label)}>{item.predicted_label}</Badge>
                                        <strong className="review-score">{item.predicted_score}/100</strong>
                                    </span>
                                </summary>

                                <div className="review-body">
                                    <div className="compare">
                                        <div className="subpanel">
                                            <h3>Your answer</h3>
                                            <p>{item.candidate_answer}</p>
                                        </div>
                                        <div className="subpanel">
                                            <h3>Reference answer</h3>
                                            <p>{item.reference_answer}</p>
                                        </div>
                                    </div>

                                    {item.review_required && (
                                        <Alert tone="warn" title="Evaluation needs review">
                                            This score is uncertain. Use the reference answer to judge your response.
                                        </Alert>
                                    )}

                                    {coverage !== undefined && coverage !== null && (
                                        <MeterBar label="Keyword coverage" trailing={`${coverage}%`} value={Number(coverage)} tone="cyan" />
                                    )}

                                    <EvaluationExplanation item={item} />
                                    {data.session.job_role === "HR Interview" && <StarCoaching item={item} />}
                                    {(matched.length > 0 || missing.length > 0) && (
                                        <div className="keywords">
                                            {matched.length > 0 && (
                                                <div>
                                                    <h3>Keywords covered</h3>
                                                    <div className="chip-wrap">{matched.map(k => <Badge key={k} tone="success">{k}</Badge>)}</div>
                                                </div>
                                            )}
                                            {missing.length > 0 && (
                                                <div>
                                                    <h3>Keywords to add</h3>
                                                    <div className="chip-wrap">{missing.map(k => <Badge key={k} tone="warn">{k}</Badge>)}</div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {(item.feedback?.suggestions || []).length > 0 && (
                                        <div className="subpanel">
                                            <h3>How to improve</h3>
                                            <ul className="tidy-list">
                                                {item.feedback.suggestions.map((text, j) => (
                                                    <li key={j}>{text}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </details>
                        );
                    })}
                </div>
            </section>

            <p className="notice">{data.evaluation_notice}</p>

            <div className="actions">
                <Link className="btn" to="/setup"><Play size={17} /> Practice again</Link>
                <Link className="btn secondary" to="/dashboard">Dashboard</Link>
            </div>
        </>
    );
}
