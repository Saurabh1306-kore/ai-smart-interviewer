import CareerPortfolio from "./pages/CareerPortfolio";
import LanguageProvider from "./components/LanguageProvider";
import MultilingualPractice from "./pages/MultilingualPractice";
import Rewards from "./pages/Rewards";
import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { verifyDemoAccess } from "./services/api";
import AccountGate from "./components/AccountGate";
import Layout from "./components/Layout";
import LoginScreen from "./components/LoginScreen";
import { PageSkeleton } from "./components/ui";
import HomePage from "./pages/Home";
import InterviewSetup from "./pages/InterviewSetup";

// Heavier pages are split into separate files and loaded on demand.
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const QuestionGenerator = lazy(() => import("./pages/QuestionGenerator"));
const CareerCoach = lazy(() => import("./pages/CareerCoach"));
const CodingStudio = lazy(() => import("./pages/CodingStudio"));
const RoundStudio = lazy(() => import("./pages/RoundStudio"));
const LearningCenter = lazy(() => import("./pages/LearningCenter"));
const AssessmentCenter = lazy(() => import("./pages/AssessmentCenter"));
const ResumeIntelligence = lazy(() => import("./pages/ResumeIntelligence"));
const LiveInterview = lazy(() => import("./pages/LiveInterview"));
const ResultsPage = lazy(() => import("./pages/Results"));
const AdvancedDashboard = lazy(() => import("./pages/Dashboard"));
const HistoryPage = lazy(() => import("./pages/History"));
const MLDiagnostics = lazy(() => import("./pages/MLDiagnostics"));


// ==========================================
// DEMO PASSWORD GATE (authentication logic unchanged)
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
    return (
        <LoginScreen
            password={password}
            setPassword={setPassword}
            busy={busy}
            error={error}
            onSubmit={e => {e.preventDefault(); verify(password);}}
        />
    );
}


// ==========================================
// APPLICATION ROUTING
// ==========================================

export default function App() {
    return <DemoGate><AccountGate><InterviewApplication /></AccountGate></DemoGate>;
}

function InterviewApplication() {

    return (
        <BrowserRouter>
            <LanguageProvider><Layout>
                <Suspense fallback={<PageSkeleton />}>
                    <Routes>
                        <Route path="/" element={<HomePage />} />

                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/languages" element={<MultilingualPractice />} />
                        <Route path="/portfolio" element={<CareerPortfolio />} />
                        <Route path="/rewards" element={<Rewards />} />
                        <Route path="/generate" element={<QuestionGenerator />} />
                        <Route path="/coach" element={<CareerCoach />} />
                        <Route path="/coding" element={<CodingStudio />} />
                        <Route path="/rounds" element={<RoundStudio />} />
                        <Route path="/learning" element={<LearningCenter />} />
                        <Route path="/assessments" element={<AssessmentCenter />} />
                        <Route path="/resume" element={<ResumeIntelligence />} />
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
                </Suspense>
            </Layout></LanguageProvider>
        </BrowserRouter>
    );
}
