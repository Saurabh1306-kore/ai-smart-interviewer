export function score(qs,answers,penalty=0){let correct=0,wrong=0;for(const q of qs){if(answers[q.id]===q.correct)correct++;else if(answers[q.id]!=null)wrong++;}return {correct,wrong,answered:correct+wrong,total:qs.length,score:qs.length?Math.round(100*(correct-penalty*wrong)/qs.length):0};}
export function nextDifficulty(q,answer){return answer===q.correct?'Intermediate':'Beginner';}
export function shuffle(a){return [...a].map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}
