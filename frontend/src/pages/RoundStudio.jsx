import { accountLocal, accountSession } from "../services/accountStorage";
import {useState,useEffect} from "react";
import {Link} from "react-router-dom";
import {getRoles,startInterview,getResults} from "../services/api";
import {scenarios,advance} from "./roundLogic.mjs";
const key="interviewer_round_studio_v1";
const initial={id:null,index:0,answers:[],technical:null};
function load(){try{return JSON.parse(accountSession.getItem(key))||initial;}catch{return initial;}}
export default function RoundStudio(){
 const [state,setState]=useState(load),[roles,setRoles]=useState([]),[role,setRole]=useState(""),[name,setName]=useState(""),[answer,setAnswer]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{getRoles().then(x=>{setRoles(x.roles.filter(r=>r!=="HR Interview"));}).catch(()=>setError("Could not load roles."));},[]);
 useEffect(()=>{try{accountSession.setItem(key,JSON.stringify(state));}catch{setError("Browser storage unavailable; progress may not survive refresh.");}},[state]);
 async function start(){setBusy(true);setError("");try{const x=await startInterview({candidate_name:name.trim(),job_role:role,difficulty:"Beginner",interview_mode:"Text",total_questions:3,adaptive_enabled:true});setState({...initial,id:x.session.session_id});}catch{setError("Unable to start technical round.");}finally{setBusy(false);}}
 async function check(){setBusy(true);setError("");try{const x=await getResults(state.id);if(x.session.status!=="Completed"||x.session.answered_questions!==3){setError("Complete all three technical answers before continuing. Reset if you ended early.");return;}setState(s=>({...s,technical:x.session.average_score}));}catch{setError("Technical results unavailable.");}finally{setBusy(false);}}
 const q=scenarios[state.index];
 return <section className="card"><h1>Multi-round interview studio</h1><p>Technical ML interview followed by managerial and HR scenario coaching. Scenario responses stay in this browser tab session; they are not included in technical scores or server history.</p>
 <p>Technical: {state.technical!==null?"Completed":state.id?"In progress":"Not started"} · Managerial: {Math.min(state.index,3)}/3 · HR: {Math.max(0,state.index-3)}/3</p>
 {error&&<p role="alert">{error}</p>}
 {!state.id?<div><label>Candidate name <input value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></label><label>Role <select value={role} onChange={e=>setRole(e.target.value)}><option value="">Choose role</option>{roles.map(r=><option key={r}>{r}</option>)}</select></label><button className="btn" disabled={busy||!name.trim()||!role} onClick={start}>Start technical round</button></div>:state.technical===null?<div className="actions"><Link className="btn" to={`/interview/${state.id}?experience=practice`}>Open technical interview</Link><button className="btn" disabled={busy} onClick={check}>Check completion and continue</button></div>:q?<div><h2>{q.round} round · Question {state.index%3+1}/3</h2><p>{q.question}</p><textarea aria-label="Scenario response" rows={7} maxLength={10000} value={answer} onChange={e=>setAnswer(e.target.value)}/><button className="btn" disabled={!answer.trim()} onClick={()=>{setState(s=>advance(s,answer));setAnswer("");}}>Submit and continue</button></div>:<h2>All three rounds completed</h2>}
 {state.technical!==null&&<p>Technical estimated score: {state.technical}/100. <Link to={`/results/${state.id}`}>Full technical report</Link></p>}
 {state.answers.length>0&&<div><h2>Scenario coaching</h2><p>Literal keyword prompts only; missing words do not establish missing skills. Use specific examples and explain your reasoning.</p>{state.answers.map((a,i)=><details key={i}><summary>{scenarios[i].round}: {scenarios[i].question}</summary><p>{a.answer}</p><p>Prompt words mentioned: {a.mentioned.join(", ")||"None"}</p><p>Consider discussing: {a.revise.join(", ")||"Add concrete evidence and outcomes"}</p></details>)}</div>}
 <button className="btn secondary" disabled={busy} onClick={()=>{if(window.confirm("Clear this browser's round progress? Technical history is retained.")){setState(initial);setAnswer("");setError("");}}}>Reset round studio</button></section>;
}
