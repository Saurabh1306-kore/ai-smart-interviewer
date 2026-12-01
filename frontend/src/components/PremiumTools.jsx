import {useEffect,useRef,useState} from "react";
import {Link,useNavigate,useLocation} from "react-router-dom";
import {accountLocal} from "../services/accountStorage";
import {modules,searchModules} from "./premiumLogic.mjs";
import "./premiumTools.css";
const notices=["Create a career plan to organize daily practice.","Review experimental ML feedback before drawing conclusions.","Try the learning center for spaced revision."];
const tour=[["Interview Studio","Choose a role and practice with text, voice or camera."],["Assessment and coding","Practice MCQs and Python challenges."],["Career Coach","Build a daily preparation roadmap."],["Analytics","Review your own interview history and estimated scores."]];
function read(k){try{return accountLocal.getItem(k)}catch{return null}}
function save(k,v){try{accountLocal.setItem(k,v)}catch{}}
export default function PremiumTools(){
 const [mode,M]=useState(""),[q,Q]=useState(""),[step,S]=useState(0),[seen,V]=useState(()=>read("premium_notices")==="yes"),[welcome,W]=useState(()=>read("premium_tour")!=="yes");
 const dialog=useRef(null),trigger=useRef(null),nav=useNavigate(),location=useLocation();
 function open(m){trigger.current=document.activeElement;Q("");S(0);M(m)}
 function close(){M("")}
 function finish(){save("premium_tour","yes");W(false);close()}
 useEffect(()=>{const key=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();open("search")}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[]);
 useEffect(()=>{M("")},[location.pathname]);
 useEffect(()=>{const el=dialog.current;if(mode&&!el.open)el.showModal();if(!mode&&el.open){el.close();trigger.current?.focus()}},[mode]);
 const results=searchModules(q);
 function go(path){close();nav(path)}
 return <section className="premium-tools" aria-label="Workspace tools"><div className="premium-actions"><button className="btn secondary" onClick={()=>open("search")}>Search modules <kbd>Ctrl K</kbd></button><button className="btn secondary" onClick={()=>{open("notices");V(true);save("premium_notices","yes")}}>Practice tips{!seen?" (3 new)":""}</button><button className="btn secondary" onClick={()=>open("tour")}>Product tour</button><Link className="btn secondary" to="/coach">My plan</Link></div>{welcome&&location.pathname==="/"&&<div className="premium-welcome"><strong>Welcome to your workspace</strong><span>Explore the platform with a short guided tour.</span><button className="btn" onClick={()=>open("tour")}>Get started</button><button className="btn secondary" onClick={finish}>Dismiss</button></div>}
 <dialog ref={dialog} className="premium-dialog" onCancel={e=>{e.preventDefault();close()}} aria-labelledby="premium-title"><div className="premium-dialog-head"><h2 id="premium-title">{mode==="search"?"Find a module":mode==="tour"?"Product tour":"Practice tips"}</h2><button className="btn secondary" onClick={close}>Close</button></div>{mode==="search"&&<><input autoFocus aria-label="Search modules" placeholder="Search coding, resume, analytics…" value={q} onChange={e=>Q(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&results.length)go(results[0][1])}}/><div className="premium-results">{results.map(([name,path,tags])=><button key={path} className="btn secondary" onClick={()=>go(path)}>{name}<small>{tags}</small></button>)}{!results.length&&<p>No matching modules. Try another search.</p>}</div><small>Enter opens first result. Escape closes.</small></>}{mode==="notices"&&<><p>Local preparation suggestions, not live notifications.</p>{notices.map(n=><p key={n}>{n}</p>)}</>}{mode==="tour"&&<><p>Step {step+1} of {tour.length}</p><h3>{tour[step][0]}</h3><p>{tour[step][1]}</p><div className="premium-actions"><button className="btn secondary" disabled={!step} onClick={()=>S(step-1)}>Previous</button><button className="btn" onClick={()=>step===tour.length-1?finish():S(step+1)}>{step===tour.length-1?"Finish":"Next"}</button></div></>}</dialog></section>
}
