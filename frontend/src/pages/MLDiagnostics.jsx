import ResearchPanel from "../components/ResearchPanel";
import { useEffect, useRef, useState } from "react";
import {
    Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import { getMLDiagnostics, getMLGraph } from "../services/api";
import {
    Alert, Badge, Icon, MeterBar, PageHeader, PageSkeleton, ScoreRing, Skeleton, Stat
} from "../components/ui";

const pct = x => {
    const n = Number(x);
    return Number.isFinite(n) ? (n * 100).toFixed(2) + "%" : "N/A";
};
const num = x => {
    const n = Number(x);
    return Number.isFinite(n) ? n.toFixed(3) : "N/A";
};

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

const normalize = s => String(s || "").toLowerCase().replace(/[^a-z]/g, "");

const METHODS = [
    { name: "Logistic Regression", kind: "Classifier", task: "Answer relevance classification", match: ["logisticregression"] },
    { name: "Naive Bayes", kind: "Classifier", task: "Probabilistic answer classification", match: ["naivebayes"] },
    { name: "K-Nearest Neighbors", kind: "Classifier", task: "Answer classification", match: ["knn", "knearestneighbors", "knearestneighbours"] },
    { name: "Support Vector Machine", kind: "Classifier", task: "Answer classification", match: ["svm", "supportvectormachine"] },
    { name: "Decision Tree", kind: "Classifier", task: "Rule-based answer classification", match: ["decisiontree"] },
    { name: "Multiple Linear Regression", kind: "Regression", task: "Estimated answer score prediction", match: [] },
    { name: "K-Means Clustering", kind: "Clustering", task: "Grouping individual response patterns", match: [] },
    { name: "Principal Component Analysis", kind: "Dimensionality reduction", task: "Compressing features for analysis", match: [] },
    { name: "Voting Ensemble", kind: "Classifier", task: "Combined prediction and consistency checking", match: ["votingensemble", "voting"] }
];

const TABS = [
    ["overview", "Overview"],
    ["classification", "Classification"],
    ["regression", "Regression"],
    ["unsupervised", "Clustering and PCA"],
    ["dataset", "Dataset"],
    ["graphs", "Saved graphs"]
];

function Phase({ kind }) {
    const tone = kind === "Training" ? "info" : kind === "Validation" ? "brand" : "success";
    return <Badge tone={tone}>{kind}</Badge>;
}

function Table({ rows, columns }) {
    return (
        <div className="table-wrap">
            <table className="data-table">
                <thead>
                    <tr>{columns.map(([k, label]) => <th key={k} scope="col">{label}</th>)}</tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={i}>
                            {columns.map(([k, , fmt]) => <td key={k}>{fmt ? fmt(r[k]) : String(r[k] ?? "")}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// Each graph is requested only when its tab is opened and it scrolls into view.
function Graph({ name }) {
    const [url, setUrl] = useState("");
    const [error, setError] = useState(false);
    const [visible, setVisible] = useState(false);
    const holder = useRef(null);

    useEffect(() => {
        const node = holder.current;
        if (!node || typeof IntersectionObserver === "undefined") {
            setVisible(true);
            return undefined;
        }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(e => e.isIntersecting)) {
                setVisible(true);
                observer.disconnect();
            }
        }, { rootMargin: "200px" });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!visible) return undefined;
        let alive = true, objectUrl;
        getMLGraph(name)
            .then(blob => {
                if (alive) {
                    objectUrl = URL.createObjectURL(blob);
                    setUrl(objectUrl);
                }
            })
            .catch(() => { if (alive) setError(true); });
        return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }, [name, visible]);

    return (
        <section className="panel graph-panel" ref={holder}>
            <h3 className="graph-title">{name.replace(/\.png$/, "").replaceAll("_", " ")}</h3>
            {error ? <Alert tone="warn" title="Graph unavailable" />
                : url ? <img className="graph-img" src={url} alt={name.replace(/\.png$/, "").replaceAll("_", " ")} />
                    : <Skeleton height={220} />}
        </section>
    );
}

function ExistingMLDiagnostics() {
    const [d, setD] = useState(null);
    const [error, setError] = useState(false);
    const [tab, setTab] = useState("overview");

    useEffect(() => {
        let alive = true;
        getMLDiagnostics()
            .then(x => { if (alive) setD(x); })
            .catch(() => { if (alive) setError(true); });
        return () => { alive = false; };
    }, []);

    if (error) {
        return (
            <>
                <PageHeader title="Machine learning diagnostics" />
                <Alert tone="error" title="Unable to load saved reports">
                    Check the backend connection and report files, then reload the page.
                </Alert>
            </>
        );
    }
    if (!d) return <PageSkeleton cards={4} />;

    const c = d.config || {};
    const t = d.test?.[0] || {};
    const r = d.regression?.[0] || {};
    const k = d.clustering?.[0] || {};
    const total = Object.values(d.splits || {}).reduce((a, b) => a + b, 0);
    const classification = d.classification || [];
    const comparison = classification.map(x => ({
        name: x.Model,
        Accuracy: Number(x.Accuracy) * 100,
        "F1 score": Number(x.F1_Score) * 100
    }));
    const selectedKey = normalize(t.Model);
    const classRows = d.report?.filter(x => ["Irrelevant", "Partially Relevant", "Relevant"].includes(x[""])) || [];
    const profiles = d.profiles || [];
    const phaseFor = name => {
        const n = name.toLowerCase();
        if (n.includes("train")) return "Training";
        if (n.includes("val")) return "Validation";
        return "Test";
    };

    function methodMetrics(m) {
        if (m.kind === "Classifier") {
            const row = classification.find(x => m.match.includes(normalize(x.Model)));
            const selected = m.match.includes(selectedKey);
            return (
                <>
                    {row
                        ? <div className="mm"><Phase kind="Validation" /><span>Accuracy {pct(row.Accuracy)}</span></div>
                        : <div className="mm muted">No validation row in saved report</div>}
                    {selected && <div className="mm"><Phase kind="Test" /><span>Accuracy {pct(t.Accuracy)}</span></div>}
                </>
            );
        }
        if (m.name === "Multiple Linear Regression") {
            return <div className="mm"><span>MAE {num(r.MAE)} &middot; R&sup2; {num(r.R2_Score)}</span></div>;
        }
        if (m.name === "K-Means Clustering") {
            return <div className="mm"><Phase kind="Training" /><span>Silhouette {num(k.Training_Silhouette_Score)}</span></div>;
        }
        return <div className="mm"><span>Variance retained {pct(k.PCA_Explained_Variance)}</span></div>;
    }

    return (
        <>
            <PageHeader
                title="Machine learning diagnostics"
                subtitle="Saved notebook evaluation reports for the nine ML methods."
            />

            <Alert tone="warn" title="Experimental results on synthetic data">
                Dataset: {c.dataset_type}. Human validation: {c.human_validation}. These results do not establish accuracy on real interview candidates.
            </Alert>

            <section className="panel" style={{padding:16,marginBlock:16}}><h2>Evaluation quality</h2><p>Review policy: {d.quality?.review_policy || "Legacy"}. Disagreement, confidence below 80%, or scores within three points of a category boundary require review. Confidence is not a calibrated probability of correctness.</p><p style={{overflowWrap:"anywhere"}}>Model configuration fingerprint: {d.quality?.configuration_sha256 || "Unavailable"}</p><p>Human validation remains pending. Technical scores are unchanged by the review policy.</p></section>
            <div className="tabs" role="tablist" aria-label="Diagnostics sections">
                {TABS.map(([key, label]) => (
                    <button
                        key={key}
                        role="tab"
                        id={`tab-${key}`}
                        aria-selected={tab === key}
                        aria-controls={`panel-${key}`}
                        className={tab === key ? "selected" : ""}
                        onClick={() => setTab(key)}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="tab-panel">

                {tab === "overview" && (
                    <>
                        <section className="kpi-grid">
                            <Stat label="Selected classifier" value={t.Model ?? "N/A"} small tone="brand" hint="Chosen on validation accuracy" />
                            <Stat label="Test accuracy" value={pct(t.Accuracy)} hint="Held-out synthetic test set" />
                            <Stat label="Test F1 score" value={pct(t.F1_Score)} />
                            <Stat label="Split records" value={total} hint="Training + validation + test" />
                        </section>

                        <section className="panel">
                            <h2 className="panel-title">Nine ML methods</h2>
                            <div className="legend-row">
                                <Phase kind="Training" /> <span className="muted">model fitting</span>
                                <Phase kind="Validation" /> <span className="muted">model selection</span>
                                <Phase kind="Test" /> <span className="muted">final held-out check</span>
                            </div>
                            <div className="method-grid">
                                {METHODS.map((m, i) => (
                                    <article className="method" key={m.name}>
                                        <div className="method-top">
                                            <span className="method-no">{i + 1}</span>
                                            <Badge tone="neutral">{m.kind}</Badge>
                                            {m.match.includes(selectedKey) && <Badge tone="success">Selected</Badge>}
                                        </div>
                                        <h3>{m.name}</h3>
                                        <p className="muted">{m.task}</p>
                                        {methodMetrics(m)}
                                    </article>
                                ))}
                            </div>
                        </section>

                        <section className="panel">
                            <h2 className="panel-title">How live answers are evaluated</h2>
                            <p>
                                Each answer is turned into features (TF-IDF similarity, sentence-embedding cosine similarity, keyword coverage and length). The selected classifier predicts a relevance label, the regression model estimates a score, and a consistency check flags answers where they disagree.
                            </p>
                            <p className="muted">
                                The nine methods were trained and compared in the project notebook. They do not each independently evaluate every live answer. Embedding model: {c.embedding_model}.
                            </p>
                        </section>
                    </>
                )}

                {tab === "classification" && (
                    <>
                        <section className="panel">
                            <div className="panel-head">
                                <h2 className="panel-title">Classifier comparison</h2>
                                <Phase kind="Validation" />
                            </div>
                            <p className="muted small-text">Accuracy and F1 on the validation split, used to choose the classifier.</p>
                            <div className="chart-box tall">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={comparison} layout="vertical" margin={{ right: 20, left: 4 }}>
                                        <CartesianGrid stroke="var(--border)" horizontal={false} />
                                        <XAxis type="number" domain={[0, 100]} tick={axis} stroke="var(--border-strong)" />
                                        <YAxis type="category" dataKey="name" width={130} tick={axis} stroke="var(--border-strong)" />
                                        <Tooltip {...tip} formatter={v => `${Number(v).toFixed(2)}%`} />
                                        <Legend />
                                        <Bar dataKey="Accuracy" fill="#6366f1" radius={[0, 6, 6, 0]} />
                                        <Bar dataKey="F1 score" fill="#22d3ee" radius={[0, 6, 6, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <Table rows={classification} columns={[
                                ["Model", "Model"],
                                ["Accuracy", "Accuracy", pct],
                                ["Precision", "Precision", pct],
                                ["Recall", "Recall", pct],
                                ["F1_Score", "F1", pct],
                                ["Training_Time_Seconds", "Training time (s)", num]
                            ]} />
                        </section>

                        <section className="panel">
                            <div className="panel-head">
                                <h2 className="panel-title">Selected classifier: {t.Model}</h2>
                                <Phase kind="Test" />
                            </div>
                            <div className="mini-stats four">
                                <div><span>Accuracy</span><strong>{pct(t.Accuracy)}</strong></div>
                                <div><span>Precision</span><strong>{pct(t.Precision)}</strong></div>
                                <div><span>Recall</span><strong>{pct(t.Recall)}</strong></div>
                                <div><span>F1 score</span><strong>{pct(t.F1_Score)}</strong></div>
                            </div>
                            <Table rows={classRows} columns={[
                                ["", "Class"],
                                ["precision", "Precision", pct],
                                ["recall", "Recall", pct],
                                ["f1-score", "F1", pct],
                                ["support", "Support", x => Number(x)]
                            ]} />
                            <p className="muted small-text">The confusion matrix is on the Saved graphs tab.</p>
                        </section>

                        <section className="panel">
                            <h2 className="panel-title">Hybrid evaluation examples</h2>
                            <p className="muted small-text">Three demonstration cases, not an accuracy benchmark. Agreement does not guarantee correctness.</p>
                            <Table rows={d.hybrid || []} columns={[
                                ["Test", "Example"],
                                ["KNN_Label", "KNN"],
                                ["Voting_Label", "Voting"],
                                ["Score_Based_Label", "Score label"],
                                ["Estimated_Score", "Score"],
                                ["Review_Required", "Review required"]
                            ]} />
                        </section>
                    </>
                )}

                {tab === "regression" && (
                    <section className="panel">
                        <div className="panel-head">
                            <h2 className="panel-title">Multiple linear regression</h2>
                            <Badge tone="neutral">Score estimation</Badge>
                        </div>
                        <p className="muted small-text">
                            Estimates the answer score in points. Lower error is better; R&sup2; closer to 1 means more of the score variation is explained.
                        </p>
                        <div className="kpi-grid">
                            <Stat label="MAE" value={num(r.MAE)} hint="points, average absolute error" />
                            <Stat label="MSE" value={num(r.MSE)} />
                            <Stat label="RMSE" value={num(r.RMSE)} hint="points" />
                            <Stat label={"R\u00b2 score"} value={num(r.R2_Score)} tone="brand" />
                        </div>
                        <p className="muted small-text">
                            The saved regression report does not record which data split it was computed on.
                        </p>
                    </section>
                )}

                {tab === "unsupervised" && (
                    <>
                        <div className="two-col">
                            <section className="panel">
                                <div className="panel-head">
                                    <h2 className="panel-title">K-Means clustering</h2>
                                    <Phase kind="Training" />
                                </div>
                                <div className="mini-stats two">
                                    <div><span>Clusters</span><strong>{k.Number_of_Clusters ?? "N/A"}</strong></div>
                                    <div><span>Silhouette score</span><strong>{num(k.Training_Silhouette_Score)}</strong></div>
                                </div>
                                <p className="muted small-text">Clusters describe individual responses, not candidates.</p>
                            </section>

                            <section className="panel pca-panel">
                                <h2 className="panel-title">Principal component analysis</h2>
                                <div className="pca-body">
                                    <ScoreRing
                                        value={Number(k.PCA_Explained_Variance) * 100}
                                        display={pct(k.PCA_Explained_Variance)}
                                        caption="variance retained"
                                        size={150}
                                    />
                                    <div className="pca-dims">
                                        <span>{k.Original_Dimensions ?? "?"}</span>
                                        <Icon name="right" size={18} />
                                        <span>{k.Reduced_Dimensions ?? "?"}</span>
                                        <small className="muted">dimensions</small>
                                    </div>
                                </div>
                            </section>
                        </div>

                        <section className="panel">
                            <h2 className="panel-title">Cluster profiles</h2>
                            {profiles.length > 0 && (
                                <div className="chart-box">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={profiles.map(p => ({ name: `Cluster ${p.Cluster}`, Responses: Number(p.Response_Count) }))} margin={{ left: -12, right: 8, top: 8 }}>
                                            <CartesianGrid stroke="var(--border)" vertical={false} />
                                            <XAxis dataKey="name" tick={axis} stroke="var(--border-strong)" />
                                            <YAxis tick={axis} stroke="var(--border-strong)" />
                                            <Tooltip {...tip} />
                                            <Bar dataKey="Responses" radius={[8, 8, 0, 0]}>
                                                {profiles.map((p, i) => <Cell key={i} fill={["#6366f1", "#22d3ee", "#8b5cf6", "#34d399", "#fbbf24"][i % 5]} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                            <Table rows={profiles} columns={[
                                ["Cluster", "Cluster"],
                                ["Response_Count", "Responses"],
                                ["Average_Score", "Average score", num]
                            ]} />
                        </section>
                    </>
                )}

                {tab === "dataset" && (
                    <section className="panel">
                        <h2 className="panel-title">Dataset split</h2>
                        <p>
                            Original dataset: 6,300 synthetic responses. Split records: {total}. Difference: {6300 - total} (duplicates handled before splitting).
                        </p>
                        <div className="split-bar" role="img" aria-label="Dataset split proportions">
                            {Object.entries(d.splits || {}).map(([name, count], i) => (
                                <span key={name} style={{ width: `${count / total * 100}%` }} className={`seg seg-${i % 3}`} title={`${name}: ${count}`} />
                            ))}
                        </div>
                        <div className="split-list">
                            {Object.entries(d.splits || {}).map(([name, count], i) => (
                                <div key={name}>
                                    <MeterBar
                                        label={<span className="split-label"><i className={`swatch seg-${i % 3}`} /> {name} <Phase kind={phaseFor(name)} /></span>}
                                        trailing={`${count} (${pct(count / total)})`}
                                        value={count / total * 100}
                                    />
                                </div>
                            ))}
                        </div>
                        <p className="muted small-text">
                            The split is question-group-aware. Embedding model: {c.embedding_model}.
                        </p>
                    </section>
                )}

                {tab === "graphs" && (
                    <div className="graph-grid">
                        {(d.graphs || []).map(name => <Graph key={name} name={name} />)}
                        {(d.graphs || []).length === 0 && <Alert tone="info" title="No saved graphs were found" />}
                    </div>
                )}
            </div>
        </>
    );
}

export default function MLDiagnostics(){return <><ResearchPanel/><ExistingMLDiagnostics/></>}
