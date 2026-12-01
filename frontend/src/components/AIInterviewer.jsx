import { accountLocal, accountSession } from "../services/accountStorage";
import {useEffect,useRef,useState} from "react";
import "./ai-interviewer.css";
export default function AIInterviewer({question,auto,disabled,onSpeaking}) {
 const synth=window.speechSynthesis;
 const [voices,setVoices]=useState([]),[voice,setVoice]=useState(()=>accountSession.getItem("aisi_voice")||""),[rate,setRate]=useState(()=>Number(accountSession.getItem("aisi_rate"))||1),[talk,setTalk]=useState(false),[message,setMessage]=useState("");
 const token=useRef(0), utterance=useRef(null);
 function stop(){token.current++;synth?.cancel();utterance.current=null;setTalk(false);onSpeaking(false);}
 function play(){if(!synth||disabled)return;stop();const n=token.current;const u=new SpeechSynthesisUtterance(question);u.lang="en-IN";u.rate=rate;const v=synth.getVoices().find(v=>v.voiceURI===voice);if(v)u.voice=v;u.onstart=()=>{if(n===token.current){setTalk(true);onSpeaking(true);setMessage("");}};u.onend=()=>{if(n===token.current){setTalk(false);onSpeaking(false);}};u.onerror=()=>{if(n===token.current){setTalk(false);onSpeaking(false);setMessage("Voice unavailable or blocked. Try Repeat question.");}};utterance.current=u;setTalk(true);onSpeaking(true);synth.speak(u);}
 useEffect(()=>{if(!synth)return;const load=()=>setVoices(synth.getVoices());load();synth.addEventListener("voiceschanged",load);return()=>synth.removeEventListener("voiceschanged",load);},[]);
 useEffect(()=>{if(auto)play();return()=>stop();},[question]);
 useEffect(()=>{if(disabled)stop();},[disabled]);
 return <div className="ai-interviewer"><div className={'ai-avatar '+(talk?'talking':'')} aria-hidden="true"><div className="ai-face"><i/><i/><b/></div></div><div className="ai-controls"><strong>AI Interviewer</strong><p role="status">{talk?'Speaking…':'Ready'}</p>{synth?<><label>Voice<select value={voice} onChange={e=>{setVoice(e.target.value);accountSession.setItem("aisi_voice",e.target.value);}}><option value="">System default</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select></label><label>Speed: {rate}×<input type="range" min="0.75" max="1.25" step="0.05" value={rate} onChange={e=>{setRate(Number(e.target.value));accountSession.setItem("aisi_rate",e.target.value);}}/></label><div className="actions"><button type="button" className="btn secondary btn-sm" disabled={disabled} onClick={play}>Repeat question</button><button type="button" className="btn secondary btn-sm" onClick={stop}>Stop voice</button></div></>:<p>Speech synthesis unavailable. Read the question above.</p>}{message&&<p className="muted">{message}</p>}</div></div>;
}
