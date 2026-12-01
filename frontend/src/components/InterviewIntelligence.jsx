import { Link } from "react-router-dom";
export default function InterviewIntelligence({data}) {
 const report = data.interview_intelligence;
 if (!report) return null;
 const topics = [...report.topics].sort((a,b)=>a.score-b.score);
 const weakest = topics[0];
 return <section className="panel" style={{marginTop:20,padding:20}}>
 <h2>Interview intelligence</h2>
 <p className="muted">Session-level concept observations, not verified knowledge or honesty measures.</p>
 <h3>Concepts covered</h3><p>{report.covered.map(([k,n])=>`${k} (${n})`).join(" · ") || "None recorded"}</p>
 <h3>Concepts to revise</h3><p>{report.missing.map(([k,n])=>`${k} (${n})`).join(" · ") || "None recorded"}</p>
 <h3>Response similarity</h3><p>{report.repeated_pairs.length ? report.repeated_pairs.map(p=>`Answers ${p.first} and ${p.second}`).join("; ") : "No highly overlapping long answers detected."}</p>
 <p className="muted">Similar wording can be legitimate. This is not a cheating or contradiction detector.</p>
 <h3>Personalized next steps</h3><p>{report.review_count} answers require evaluation review.</p>
 {weakest && <><p>Start by revising {weakest.topic} (estimated average {weakest.score}/100).</p><Link className="btn secondary" to={`/setup?role=${encodeURIComponent(data.session.job_role)}&topic=${encodeURIComponent(weakest.topic)}`}>Practice this topic</Link></>}
 </section>;
}
