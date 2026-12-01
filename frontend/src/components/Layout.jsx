import {useLanguage,LanguageSelector} from "./LanguageProvider";
import api from "../services/api";
import PremiumTools from "./PremiumTools";
import { accountLocal, accountSession } from "../services/accountStorage";
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BarChart3, Brain, History, Home, Mic } from "lucide-react";
import { Icon } from "./ui";

const NAV = [
    { to: "/", label: "Overview", Glyph: Home, end: true },
    { to: "/setup", label: "Interview Studio", Glyph: Mic },
    { to: "/dashboard", label: "Performance Analytics", Glyph: BarChart3 },
    { to: "/history", label: "Interview History", Glyph: History },
    { to: "/models", label: "ML Intelligence", Glyph: Brain }
];

function readStored(key, fallback) {
    try {
        return accountLocal.getItem(key) ?? fallback;
    } catch {
        return fallback;
    }
}

function writeStored(key, value) {
    try {
        accountLocal.setItem(key, value);
    } catch {
        /* storage can be unavailable; the preference simply is not saved */
    }
}

export default function Layout({ children }) {
    const location = useLocation();
    const {t}=useLanguage();
    const [admin,setAdmin]=useState(false);
    useEffect(()=>{let live=true; api.get("/api/accounts/me").then(r=>{if(live)setAdmin(r.data.is_admin===true)}).catch(()=>{});return()=>{live=false}},[]);
    const [collapsed, setCollapsed] = useState(() => readStored("aisi_sidebar", "open") === "collapsed");
    const [mobileOpen, setMobileOpen] = useState(false);
    const [theme, setTheme] = useState(() =>
        document.documentElement.dataset.theme === "light" ? "light" : "dark"
    );

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        writeStored("aisi_theme", theme);
    }, [theme]);

    useEffect(() => {
        writeStored("aisi_sidebar", collapsed ? "collapsed" : "open");
    }, [collapsed]);

    // Close the mobile drawer and return to the top when the page changes.
    useEffect(() => {
        setMobileOpen(false);
        window.scrollTo(0, 0);
    }, [location.pathname]);

    useEffect(() => {
        if (!mobileOpen) return undefined;
        const onKey = e => { if (e.key === "Escape") setMobileOpen(false); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [mobileOpen]);

    const toggleTheme = () => setTheme(t => (t === "dark" ? "light" : "dark"));

    return (
        <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
            <a className="skip-link" href="#main">Skip to content</a>

            <header className="mobile-bar">
                <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setMobileOpen(true)}
                    aria-label="Open navigation"
                    aria-expanded={mobileOpen}
                >
                    <Icon name="menu" size={20} />
                </button>
                <span className="mobile-brand">
                    <img className="pro-logo small" src="/pro-brand.svg" alt="" />
                    AI Smart Interviewer
                </span>
                <button
                    type="button"
                    className="icon-btn"
                    onClick={toggleTheme}
                    aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                >
                    <Icon name={theme === "dark" ? "sun" : "moon"} size={19} />
                </button>
            </header>

            {mobileOpen && (
                <div
                    className="scrim"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                />
            )}

            <aside className={`sidebar ${mobileOpen ? "is-open" : ""}`} aria-label="Primary">
                <div className="sidebar-top">
                    <NavLink to="/" className="brand" aria-label="AI Smart Interviewer home">
                        <img className="pro-logo" src="/pro-brand.svg" alt="" />
                        <span className="brand-text">
                            <strong>AI Smart Interviewer Pro</strong>
                            <small>Career preparation platform</small>
                        </span>
                    </NavLink>
                    <button
                        type="button"
                        className="icon-btn sidebar-close"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Close navigation"
                    >
                        <Icon name="x" size={18} />
                    </button>
                </div>

                <nav className="nav">
                    {admin && <NavLink to="/admin">{t("Administrator Dashboard")}</NavLink>}
                    {[["Workspace", NAV.slice(0,1)], ["Interview studio", [...NAV.slice(1,2), {to:"/resume",label:"Resume & Job Intelligence",Glyph:Brain},{to:"/rounds",label:"Multi-round Studio",Glyph:Mic},{to:"/generate",label:"Question Generator",Glyph:Brain},{to:"/languages",label:"Multilingual Practice",Glyph:Mic}]], ["Assessments", [{to:"/assessments",label:"Assessment Center",Glyph:Brain},{to:"/coding",label:"Coding Studio",Glyph:Brain}]], ["Learning", [{to:"/learning",label:"Learning Center",Glyph:Brain},{to:"/coach",label:"Career Coach",Glyph:Brain}]], ["Insights", [...NAV.slice(2,4), {to:"/portfolio",label:"Career Portfolio",Glyph:Brain},{to:"/rewards",label:"Rewards & Leaderboard",Glyph:Brain}]], ["System", NAV.slice(4)]].map(([group, items]) => <div className="pro-nav-group" key={group}><span className="pro-nav-heading">{t(group)}</span>{items.map(({ to, label, Glyph, end }) => (
                        <NavLink key={to} to={to} end={end} className="nav-link" data-tip={t(label)}>
                            <Glyph size={20} />
                            <span className="nav-label">{t(label)}</span>
                        </NavLink>
                    ))}</div>)}
                </nav>

                <div className="sidebar-bottom">
                    <button
                        type="button"
                        className="nav-link nav-action"
                        onClick={toggleTheme}
                        data-tip={theme === "dark" ? "Light theme" : "Dark theme"}
                    >
                        <Icon name={theme === "dark" ? "sun" : "moon"} size={20} />
                        <span className="nav-label">{theme === "dark" ? "Light theme" : "Dark theme"}</span>
                    </button>
                    <button
                        type="button"
                        className="nav-link nav-action collapse-toggle"
                        onClick={() => setCollapsed(c => !c)}
                        aria-pressed={collapsed}
                        data-tip={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        <Icon name={collapsed ? "right" : "left"} size={20} />
                        <span className="nav-label">Collapse sidebar</span>
                    </button>
                    <p className="sidebar-footnote">
                        AI-Powered Adaptive Mock Interview and Personalized Feedback System
                    </p>
                </div>
            </aside>

            <main className="main" id="main">
                <div className="main-inner"><div className="pro-topbar"><span>Workspace / {NAV.find(n => n.to === location.pathname)?.label || (location.pathname.startsWith("/interview/") ? "Live interview" : location.pathname.startsWith("/results/") ? "Results" : "Overview")}</span><span className="pro-version">V5 Professional Plus · Development</span></div><LanguageSelector /><PremiumTools />{children}</div>
            </main>
        </div>
    );
}
