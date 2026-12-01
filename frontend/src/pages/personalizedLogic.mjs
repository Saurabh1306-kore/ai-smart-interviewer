export function plan({have,need,projects,experience,focus,difficulty}) {
 const unique=a=>[...new Set(a.map(x=>x.trim()).filter(Boolean))];
 const skills=unique(focus==='gap'?need.filter(x=>!have.includes(x)):focus==='job'?need:have);
 const depth=difficulty==='Advanced'?' Discuss trade-offs and failure cases.':difficulty==='Intermediate'?' Explain your approach and give an example.':' Explain the basic idea.';
 const rows=skills.slice(0,12).map(skill=>({kind:'Skill',skill,question:`How would you apply ${skill} in a practical task?${depth}`}));
 if(focus==='resume') {
 for(const name of unique(projects.split(/\n/)).slice(0,5)) rows.push({kind:'Project',skill:'',question:`Describe your contribution to ${name}.${depth}`});
 for(const name of unique(experience.split(/\n/)).slice(0,5)) rows.push({kind:'Experience',skill:'',question:`Describe a challenge during ${name} and how you handled it.`});
 }
 return rows;
}
export function coverage(rows,answers){const skills=[...new Set(rows.filter(r=>r.skill).map(r=>r.skill))];const covered=skills.filter(s=>rows.some((r,i)=>r.skill===s&&Boolean(answers[i]?.trim())));return {covered,remaining:skills.filter(s=>!covered.includes(s)),answered:rows.filter((_,i)=>Boolean(answers[i]?.trim())).length};}
export function matchingTopics(topics,skills){const norm=s=>' '+s.toLowerCase().replace(/[^a-z0-9+#]+/g,' ').trim()+' ';return topics.filter(t=>skills.some(s=>norm(t).includes(norm(s))||norm(s).includes(norm(t))));}
