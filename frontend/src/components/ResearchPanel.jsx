import {useEffect,useState} from "react";
import api from "../services/api";
export default function ResearchPanel(){
 const [data,setData]=useState(null),[error,setError]=useState(false);
 useEffect(()=>{let alive=true;api.get("/api/diagnostics/research").then(r=>{if(alive)setData(r.data)}).catch(()=>{if(alive)setError(true)});return()=>{alive=false}},[]);
 if(error)return <section><h2>Experimental research</h2><p>Research reports unavailable. Run Phase 35 locally.</p></section>;
 if(!data)return <p>Loading research reports…</p>;
 const {summary:s,human:h,comparison:c}=data; const pct=x=>Number.isFinite(Number(x))&&x!=null?(100*Number(x)).toFixed(2)+"%":"Not available";
 return <section style={{padding:20,border:"1px solid #64748b",borderRadius:12,marginBottom:20}}><h2>Phase 35 · Experimental ML research</h2><p>Separate synthetic-data benchmark. Production classifier unchanged. Not evidence of real-world interview accuracy.</p><p>Selected: {s.selected_model} · Test accuracy: {pct(s.accuracy)} · Macro F1: {pct(s.macro_f1)}</p><p>Training: {s.train} · Test: {s.test} · Group overlap: {s.group_overlap}</p><p>Regression MAE: {Number(s.MAE).toFixed(2)} · RMSE: {Number(s.RMSE).toFixed(2)} · R²: {Number(s.R2).toFixed(3)} · ECE: {pct(s.ECE)}</p><div style={{overflowX:"auto"}}><table><thead><tr><th>Model</th><th>CV macro F1</th><th>Parameters</th></tr></thead><tbody>{c.map(m=><tr key={m.Model}><td>{m.Model}</td><td>{pct(m.CV_Macro_F1)}</td><td>{m.Parameters}</td></tr>)}</tbody></table></div><h3>Human validation</h3><p>{h.valid_reviews??0} / {h.sample_rows??210} valid review rows · {h.status}</p><p>Independent human-answer testing: Pending.</p>{h.label_agreement!=null&&<p>Human vs synthetic label agreement: {pct(h.label_agreement)} (reviewed subset only)</p>}</section>
}
