import {accountLocal} from "../services/accountStorage";
import { useEffect, useState } from "react";
import { PerformanceOverview } from "../components/PerformanceInsights";
import { Link } from "react-router-dom";
import {
    Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
    ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import { getDashboardStats, getHistory } from "../services/api";
import {
    Alert, EmptyState, Icon, PageHeader, PageSkeleton, Stat, formatDate
} from "../components/ui";

const COLORS = ["#6366f1", "#22d3ee", "#8b5cf6", "#34d399", "#fbbf24", "#f472b6", "#fb923c"];

const tip = {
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

const axis = { fill: "var(--muted)", fontSize: 12 };

export default function Dashboard() {
    const [prefs, setPrefs] = useState(() => {try{return JSON.parse(accountLocal.getItem("premium_dashboard") || "{}") || {}}catch{return {}}});
    function toggle(k){const next={...prefs,[k]:prefs[k]===false};setPrefs(next);try{accountLocal.setItem("premium_dashboard",JSON.stringify(next))}catch{}}
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let alive = true;
        setError("");
        Promise.all([getDashboardStats(), getHistory()])
            .then(([stats, history]) => {
                if (alive) setData({ stats, sessions: history.sessions });
            })
            .catch(() => {
                if (alive) setError("Could not load dashboard. Check backend connection.");
            });
        return () => { alive = false; };
    }, [refresh]);

    const reload = () => {
        setData(null);
        setRefresh(x => x + 1);
    };

    if (error) {
        return (
            <>
                <PageHeader title="Performance dashboard" />
                <Alert
                    tone="error"
                    title={error}
                    action={<button className="btn" onClick={() => setRefresh(x => x + 1)}>Retry</button>}
                >
                    The free backend may be waking up. Wait a moment and retry.
                </Alert>
            </>
        );
    }

    if (!data) return <PageSkeleton cards={4} />;

    const { stats: s, sessions } = data;
    const hasAnswers = Boolean(s.total_answers);
    const roles = Object.entries(s.role_distribution).map(([name, count]) => ({ name, count }));
    const trend = sessions
        .filter(x => x.status === "Completed" && x.answered_questions > 0)
        .slice()
        .reverse()
        .map(x => ({ name: `#${x.session_id}`, score: x.average_score }));
    const completion = [
        { name: "Completed", value: s.completed_interviews },
        { name: "Active", value: s.active_interviews }
    ].filter(x => x.value > 0);

    return (
        <>
            <div className="premium-dashboard-options" aria-label="Dashboard preferences">{[["overview","Detailed analytics"],["charts","Trend and completion"],["activity","Roles and recent activity"]].map(([k,label])=><label key={k}><input type="checkbox" checked={prefs[k]!==false} onChange={()=>toggle(k)}/>{label}</label>)}</div>
            {prefs.overview!==false && <PerformanceOverview sessions={data.sessions} />}
            <PageHeader
                title="Performance dashboard"
                subtitle="Your saved practice sessions. Scores are experimental estimates."
                actions={
                    <button className="btn secondary" onClick={reload}>
                        <Icon name="refresh" size={16} /> Refresh
                    </button>
                }
            />

            <div className="pro-dashboard-intro"><div><strong>Practice intelligence</strong><p className="muted">Track activity, review estimated performance and plan your next session.</p></div><Link className="btn" to="/setup">Start practice</Link></div><section className="kpi-grid" aria-label="Key figures">
                <Stat label="Total interviews" value={s.total_interviews} />
                <Stat label="Completed interviews" value={s.completed_interviews} tone="success" />
                <Stat label="Average estimated score" value={hasAnswers ? `${s.average_score}%` : "N/A"} tone="brand" />
                <Stat label="Highest estimated score" value={hasAnswers ? `${s.highest_score}%` : "N/A"} tone="brand" />
            </section>

            <section className="mini-stats" aria-label="Other figures">
                <div><span>Active interviews</span><strong>{s.active_interviews}</strong></div>
                <div><span>Total answers</span><strong>{s.total_answers}</strong></div>
                <div><span>Answers needing review</span><strong>{s.answers_requiring_review}</strong></div>
            </section>

            <div className="two-col wide-left" hidden={prefs.charts===false} style={prefs.charts===false?{display:"none"}:undefined}>
                <section className="panel">
                    <h2 className="panel-title">Performance trend</h2>
                    <p className="muted small-text">Estimated average score of each completed interview.</p>
                    {trend.length ? (
                        <div className="chart-box tall">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.45} />
                                            <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid stroke="var(--border)" vertical={false} />
                                    <XAxis dataKey="name" tick={axis} stroke="var(--border-strong)" />
                                    <YAxis domain={[0, 100]} tick={axis} stroke="var(--border-strong)" />
                                    <Tooltip {...tip} />
                                    <Area
                                        type="monotone"
                                        dataKey="score"
                                        name="Score"
                                        stroke="#818cf8"
                                        strokeWidth={3}
                                        fill="url(#trendFill)"
                                        dot={{ r: 4, fill: "#22d3ee", strokeWidth: 0 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <EmptyState icon="activity" title="No completed scored interviews yet" text="Finish an interview to start your performance trend." to="/setup" cta="Start practice" />
                    )}
                </section>

                <section className="panel">
                    <h2 className="panel-title">Interview completion</h2>
                    {completion.length ? (
                        <div className="chart-box tall">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={completion}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius="58%"
                                        outerRadius="82%"
                                        paddingAngle={3}
                                        stroke="none"
                                    >
                                        {completion.map(x => (
                                            <Cell key={x.name} fill={x.name === "Completed" ? "#34d399" : "#6366f1"} />
                                        ))}
                                    </Pie>
                                    <Tooltip {...tip} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <EmptyState title="No interviews yet" text="Completion breakdown appears after your first session." />
                    )}
                </section>
            </div>

            <div className="two-col" hidden={prefs.activity===false} style={prefs.activity===false?{display:"none"}:undefined}>
                <section className="panel">
                    <h2 className="panel-title">Job role distribution</h2>
                    {roles.length ? (
                        <div className="chart-box" style={{ height: Math.max(220, roles.length * 44) }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={roles} layout="vertical" margin={{ left: 4, right: 20 }}>
                                    <XAxis type="number" allowDecimals={false} tick={axis} stroke="var(--border-strong)" />
                                    <YAxis type="category" dataKey="name" width={130} tick={axis} stroke="var(--border-strong)" />
                                    <Tooltip {...tip} />
                                    <Bar dataKey="count" name="Interviews" radius={[0, 8, 8, 0]}>
                                        {roles.map((r, i) => <Cell key={r.name} fill={COLORS[i % COLORS.length]} />)}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <EmptyState title="No role data yet" text="Practise a role to see how your sessions are spread." />
                    )}
                </section>

                <section className="panel">
                    <div className="panel-head">
                        <h2 className="panel-title">Recent interview activity</h2>
                        <Link to="/history" className="text-link">View all</Link>
                    </div>
                    {sessions.length === 0 ? (
                        <EmptyState title="No interviews yet" text="Start a mock interview to build your history." to="/setup" cta="Start practice" />
                    ) : (
                        <ul className="activity">
                            {sessions.slice(0, 8).map(x => {
                                const done = x.status === "Completed";
                                const when = formatDate(x.created_at || x.started_at || x.start_time);
                                return (
                                    <li key={x.session_id}>
                                        <span className={`dot ${done ? "ok" : "live"}`} aria-hidden="true" />
                                        <div className="activity-text">
                                            <strong>{x.job_role}</strong>
                                            <span className="muted">
                                                {x.candidate_name} &middot; {x.status} &middot; {x.answered_questions}/{x.total_questions} answers{when ? ` \u00b7 ${when}` : ""}
                                            </span>
                                        </div>
                                        <Link
                                            className="btn secondary btn-sm"
                                            to={done ? `/results/${x.session_id}` : `/interview/${x.session_id}`}
                                        >
                                            {done ? "Results" : "Resume"}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}
