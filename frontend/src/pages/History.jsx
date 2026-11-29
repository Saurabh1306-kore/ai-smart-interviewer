import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getHistory } from "../services/api";
import {
    Alert, Badge, EmptyState, Icon, PageHeader, ROLES, Skeleton,
    errorMessage, formatDate
} from "../components/ui";

export default function HistoryPage() {

    const [sessions, setSessions] = useState([]);
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [status, setStatus] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const filtered = sessions.filter(s =>
        (!role || s.job_role === role) &&
        (!status || s.status === status) &&
        `${s.candidate_name} ${s.job_role} ${s.session_id}`.toLowerCase().includes(search.toLowerCase())
    );

    useEffect(() => {
        getHistory()
            .then(data => setSessions(data.sessions))
            .catch(e => setError(errorMessage(e)))
            .finally(() => setLoading(false));
    }, []);

    const filtersActive = Boolean(search || role || status);

    function clearFilters() {
        setSearch("");
        setRole("");
        setStatus("");
    }

    return (
        <>
            <PageHeader
                title="Interview history"
                subtitle={loading ? "Loading your sessions..." : `${sessions.length} saved session${sessions.length === 1 ? "" : "s"}`}
                actions={<Link className="btn" to="/setup">New interview</Link>}
            />

            {error && <Alert tone="error" title="Could not load history">{error}</Alert>}

            <section className="panel filters">
                <div className="field">
                    <label htmlFor="h-search">Search</label>
                    <div className="input-icon">
                        <Icon name="search" size={17} />
                        <input
                            id="h-search"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Name, role or session ID"
                        />
                    </div>
                </div>
                <div className="field">
                    <label htmlFor="h-role">Role</label>
                    <select id="h-role" value={role} onChange={e => setRole(e.target.value)}>
                        <option value="">All roles</option>
                        {ROLES.map(r => <option key={r}>{r}</option>)}
                    </select>
                </div>
                <div className="field">
                    <label htmlFor="h-status">Status</label>
                    <select id="h-status" value={status} onChange={e => setStatus(e.target.value)}>
                        <option value="">All statuses</option>
                        <option>Completed</option>
                        <option>In Progress</option>
                    </select>
                </div>
            </section>

            {loading && (
                <div className="history-list" role="status" aria-label="Loading history">
                    {[0, 1, 2, 3].map(i => (
                        <div className="history-row skeleton-row" key={i}>
                            <Skeleton height={18} width="40%" />
                            <Skeleton height={14} width="25%" />
                        </div>
                    ))}
                </div>
            )}

            {!loading && !error && sessions.length === 0 && (
                <EmptyState
                    title="No interviews yet"
                    text="Your completed and in-progress sessions will appear here."
                    to="/setup"
                    cta="Start your first interview"
                />
            )}

            {!loading && sessions.length > 0 && filtered.length === 0 && (
                <EmptyState
                    icon="search"
                    title="No matching interviews"
                    text="Try a different search or clear the filters."
                />
            )}
            {!loading && sessions.length > 0 && filtered.length === 0 && filtersActive && (
                <div className="actions center">
                    <button className="btn secondary" onClick={clearFilters}>Clear filters</button>
                </div>
            )}

            {filtered.length > 0 && (
                <div className="history-list">
                    <div className="history-row history-head" aria-hidden="true">
                        <span>Interview</span>
                        <span>Status</span>
                        <span>Progress</span>
                        <span>Estimated score</span>
                        <span />
                    </div>
                    {filtered.map(session => {
                        const done = session.status === "Completed";
                        const when = formatDate(session.created_at || session.started_at || session.start_time);
                        return (
                            <div className="history-row" key={session.session_id}>
                                <div className="history-main">
                                    <strong>{session.job_role}</strong>
                                    <span className="muted">
                                        {session.candidate_name}
                                        {session.interview_mode ? ` \u00b7 ${session.interview_mode}` : ""}
                                        {when ? ` \u00b7 ${when}` : ""}
                                    </span>
                                </div>
                                <div data-label="Status">
                                    <Badge tone={done ? "success" : "info"}>
                                        <span className={`dot ${done ? "ok" : "live"}`} />
                                        {session.status}
                                    </Badge>
                                </div>
                                <div data-label="Progress">
                                    {session.answered_questions}/{session.total_questions} answers
                                </div>
                                <div data-label="Estimated score">
                                    <strong>{session.answered_questions ? `${session.average_score}%` : "N/A"}</strong>
                                </div>
                                <div className="history-action">
                                    <Link
                                        className="btn secondary btn-sm"
                                        to={done
                                            ? `/results/${session.session_id}`
                                            : `/interview/${session.session_id}`}
                                    >
                                        {done ? "View results" : "Resume interview"}
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}
