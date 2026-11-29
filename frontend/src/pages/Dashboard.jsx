import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {getDashboardStats,getHistory} from "../services/api";
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,LineChart,Line,PieChart,Pie,Cell,Legend} from "recharts";
const colors=["#818cf8","#34d399","#fbbf24","#38bdf8","#f472b6","#a78bfa","#fb923c"];
const tip={contentStyle:{background:"#1e293b",border:"1px solid #475569",color:"white"},itemStyle:{color:"white"}};
export default function Dashboard(){
 const [data,setData]=useState(null),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let alive=true; setError(""); Promise.all([getDashboardStats(),getHistory()]).then(([stats,history])=>{if(alive)setData({stats,sessions:history.sessions});}).catch(()=>{if(alive)setError("Could not load dashboard. Check backend connection.");});return()=>{alive=false;};},[refresh]);
 if(error)return <div className="error">{error} <button className="btn" onClick={()=>setRefresh(x=>x+1)}>Retry</button></div>;
 if(!data)return <div className="card">Loading dashboard...</div>;
 const {stats:s,sessions}=data;
 const roles=Object.entries(s.role_distribution).map(([name,count])=>({name,count}));
 const trend=sessions.filter(x=>x.status==="Completed"&&x.answered_questions>0).slice().reverse().map(x=>({name:`#${x.session_id}`,score:x.average_score}));
 const completion=[{name:"Completed",value:s.completed_interviews},{name:"Active",value:s.active_interviews}].filter(x=>x.value>0);
 return <><div className="page-heading"><h1>Performance Dashboard</h1><button className="btn secondary" onClick={()=>setRefresh(x=>x+1)}>Refresh</button></div><p className="muted">All local practice sessions, including test data. Scores are experimental estimates.</p>
 <div className="stats-grid">{[["Total interviews",s.total_interviews],["Completed",s.completed_interviews],["Active",s.active_interviews],["Total answers",s.total_answers],["Estimated average",s.total_answers?s.average_score+"%":"N/A"],["Highest estimated score",s.total_answers?s.highest_score+"%":"N/A"],["Needs review",s.answers_requiring_review]].map(([k,v])=><div className="stat" key={k}><span>{k}</span><h3>{v}</h3></div>)}</div>
 <div className="p16-grid"><section className="card"><h2>Completed interview progress</h2>{trend.length?<ResponsiveContainer width="100%" height={270}><LineChart data={trend}><XAxis dataKey="name" stroke="#94a3b8"/><YAxis domain={[0,100]} stroke="#94a3b8"/><Tooltip {...tip}/><Line dataKey="score" stroke={colors[0]} strokeWidth={3}/></LineChart></ResponsiveContainer>:<p>No completed scored interviews yet.</p>}</section>
 <section className="card"><h2>Interview completion</h2>{completion.length?<ResponsiveContainer width="100%" height={270}><PieChart><Pie data={completion} dataKey="value" nameKey="name" outerRadius={85} label>{completion.map((x,i)=><Cell key={x.name} fill={x.name==="Completed"?colors[1]:colors[0]}/>)}</Pie><Tooltip {...tip}/><Legend/></PieChart></ResponsiveContainer>:<p>No interviews yet.</p>}</section></div>
 <section className="card"><h2>Job role distribution</h2>{roles.length?<ResponsiveContainer width="100%" height={Math.max(220,roles.length*42)}><BarChart data={roles} layout="vertical" margin={{left:10,right:20}}><XAxis type="number" allowDecimals={false} stroke="#94a3b8"/><YAxis type="category" dataKey="name" width={130} stroke="#94a3b8"/><Tooltip {...tip}/><Bar dataKey="count" fill={colors[0]}/></BarChart></ResponsiveContainer>:<p>No role data yet.</p>}</section>
 <section className="card"><h2>Recent interviews</h2>{sessions.length===0?<p>No interviews yet. <Link to="/setup">Start practice</Link></p>:sessions.slice(0,8).map(x=><div className="p16-recent" key={x.session_id}><div><strong>{x.job_role}</strong><p className="muted">{x.candidate_name} · {x.status} · {x.answered_questions}/{x.total_questions} answers</p></div><Link className="btn secondary" to={x.status==="Completed"?`/results/${x.session_id}`:`/interview/${x.session_id}`}>{x.status==="Completed"?"Results":"Resume"}</Link></div>)}<Link to="/history">View all history</Link></section></>;
}
