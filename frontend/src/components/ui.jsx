import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle } from "lucide-react";

// ------------------------------------------------------------------
// Shared constants and helpers
// ------------------------------------------------------------------

export const ROLES = [
    "Python Developer",
    "Java Developer",
    "Software Engineer",
    "Data Analyst",
    "AI/ML Engineer",
    "Electronics Engineer",
    "HR Interview"
];

export function errorMessage(error) {
    const detail = error?.response?.data?.detail;
    return typeof detail === "string"
        ? detail
        : "Request failed. Check the backend connection and inputs.";
}

export function labelTone(label) {
    if (label === "Relevant") return "success";
    if (label === "Partially Relevant") return "warn";
    if (label === "Irrelevant") return "danger";
    return "neutral";
}

export function clampPercent(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(100, n));
}

export function formatDate(value) {
    if (!value) return "";
    const time = Date.parse(value);
    if (Number.isNaN(time)) return "";
    return new Date(time).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// ------------------------------------------------------------------
// Inline icons (stroke style matching Lucide) for glyphs not imported
// from lucide-react elsewhere in the project
// ------------------------------------------------------------------

const ICON_PARTS = {
    menu: [["path", { d: "M4 6h16M4 12h16M4 18h16" }]],
    x: [["path", { d: "M18 6 6 18M6 6l12 12" }]],
    sun: [
        ["circle", { cx: 12, cy: 12, r: 4 }],
        ["path", { d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" }]
    ],
    moon: [["path", { d: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" }]],
    eye: [
        ["path", { d: "M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" }],
        ["circle", { cx: 12, cy: 12, r: 3 }]
    ],
    eyeoff: [
        ["path", { d: "M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" }],
        ["circle", { cx: 12, cy: 12, r: 3 }],
        ["path", { d: "M3 3l18 18" }]
    ],
    search: [
        ["circle", { cx: 11, cy: 11, r: 8 }],
        ["path", { d: "M21 21l-4.3-4.3" }]
    ],
    lock: [
        ["rect", { x: 3, y: 11, width: 18, height: 11, rx: 2 }],
        ["path", { d: "M7 11V7a5 5 0 0 1 10 0v4" }]
    ],
    clock: [
        ["circle", { cx: 12, cy: 12, r: 10 }],
        ["polyline", { points: "12 6 12 12 16 14" }]
    ],
    left: [["path", { d: "M15 18l-6-6 6-6" }]],
    right: [["path", { d: "M9 18l6-6-6-6" }]],
    download: [
        ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }],
        ["polyline", { points: "7 10 12 15 17 10" }],
        ["path", { d: "M12 15V3" }]
    ],
    info: [
        ["circle", { cx: 12, cy: 12, r: 10 }],
        ["path", { d: "M12 16v-4M12 8h.01" }]
    ],
    inbox: [
        ["polyline", { points: "22 12 16 12 14 15 10 15 8 12 2 12" }],
        ["path", { d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" }]
    ],
    check: [["path", { d: "M20 6 9 17l-5-5" }]],
    refresh: [
        ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" }],
        ["path", { d: "M21 3v5h-5" }],
        ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" }],
        ["path", { d: "M8 16H3v5" }]
    ],
    zap: [["path", { d: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" }]],
    target: [
        ["circle", { cx: 12, cy: 12, r: 10 }],
        ["circle", { cx: 12, cy: 12, r: 6 }],
        ["circle", { cx: 12, cy: 12, r: 2 }]
    ],
    activity: [["path", { d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" }]],
    database: [
        ["ellipse", { cx: 12, cy: 5, rx: 9, ry: 3 }],
        ["path", { d: "M3 5v14a9 3 0 0 0 18 0V5" }],
        ["path", { d: "M3 12a9 3 0 0 0 18 0" }]
    ],
    list: [["path", { d: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" }]]
};

export function Icon({ name, size = 18, className, ...rest }) {
    const parts = ICON_PARTS[name];
    if (!parts) return null;
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            className={className}
            {...rest}
        >
            {parts.map(([Tag, props], i) => <Tag key={i} {...props} />)}
        </svg>
    );
}

// ------------------------------------------------------------------
// Building blocks
// ------------------------------------------------------------------

export function PageHeader({ title, subtitle, actions, children }) {
    return (
        <header className="page-header">
            <div className="page-header-text">
                <h1>{title}</h1>
                {subtitle && <p className="muted">{subtitle}</p>}
                {children}
            </div>
            {actions && <div className="page-header-actions">{actions}</div>}
        </header>
    );
}

export function Stat({ label, value, hint, tone = "default", small = false }) {
    return (
        <div className={`stat tone-${tone}`}>
            <span className="stat-label">{label}</span>
            <strong className={`stat-value ${small ? "small" : ""}`}>{value}</strong>
            {hint && <span className="stat-hint">{hint}</span>}
        </div>
    );
}

export function Badge({ tone = "neutral", children }) {
    return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Skeleton({ height = 16, width = "100%", radius }) {
    return (
        <span
            className="skeleton"
            style={{ height, width, borderRadius: radius }}
            aria-hidden="true"
        />
    );
}

export function PageSkeleton({ cards = 4 }) {
    return (
        <div className="page-skeleton" role="status" aria-label="Loading">
            <Skeleton height={34} width="40%" />
            <Skeleton height={16} width="60%" />
            <div className="skeleton-grid">
                {Array.from({ length: cards }).map((_, i) => (
                    <div className="card skeleton-card" key={i}>
                        <Skeleton height={14} width="50%" />
                        <Skeleton height={30} width="35%" />
                    </div>
                ))}
            </div>
            <div className="card skeleton-card">
                <Skeleton height={18} width="30%" />
                <Skeleton height={160} />
            </div>
        </div>
    );
}

export function Alert({ tone = "error", title, children, action }) {
    const Glyph = tone === "success" ? CheckCircle : tone === "info" ? null : AlertTriangle;
    return (
        <div className={`alert alert-${tone}`} role={tone === "error" ? "alert" : "status"}>
            <span className="alert-icon">
                {Glyph ? <Glyph size={19} /> : <Icon name="info" size={19} />}
            </span>
            <div className="alert-body">
                {title && <strong>{title}</strong>}
                {children && <div>{children}</div>}
            </div>
            {action && <div className="alert-action">{action}</div>}
        </div>
    );
}

export function EmptyState({ title, text, to, cta, icon = "inbox" }) {
    return (
        <div className="empty-state">
            <span className="empty-icon"><Icon name={icon} size={26} /></span>
            <strong>{title}</strong>
            {text && <p className="muted">{text}</p>}
            {to && <Link className="btn" to={to}>{cta}</Link>}
        </div>
    );
}

export function ScoreRing({ value = 0, size = 150, stroke = 12, caption = "Estimated score", display }) {
    const gradientId = "ring" + useId().replace(/[^a-zA-Z0-9]/g, "");
    const target = clampPercent(value);
    const [shown, setShown] = useState(0);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setShown(target));
        return () => cancelAnimationFrame(frame);
    }, [target]);

    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;

    return (
        <div className="ring" style={{ width: size, height: size }}>
            <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                role="img"
                aria-label={`${caption}: ${display ?? Math.round(target)}`}
            >
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="55%" stopColor="#6366f1" />
                        <stop offset="100%" stopColor="#8b5cf6" />
                    </linearGradient>
                </defs>
                <circle
                    className="ring-track"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={stroke}
                />
                <circle
                    className="ring-value"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={stroke}
                    stroke={`url(#${gradientId})`}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - shown / 100)}
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
            </svg>
            <div className="ring-center">
                <strong>{display ?? Math.round(target)}</strong>
                <span>{caption}</span>
            </div>
        </div>
    );
}

export function MeterBar({ value, tone = "brand", label, trailing }) {
    const width = clampPercent(value);
    return (
        <div className="meter">
            {(label || trailing) && (
                <div className="meter-head">
                    <span>{label}</span>
                    <strong>{trailing}</strong>
                </div>
            )}
            <div className="meter-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(width)}>
                <div className={`meter-fill meter-${tone}`} style={{ width: `${width}%` }} />
            </div>
        </div>
    );
}
