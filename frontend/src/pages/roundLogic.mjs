export const scenarios = [
 {round:"Managerial", question:"Two teammates disagree about a solution. How would you resolve the disagreement?", concepts:["listen","requirements","evidence","agreement"]},
 {round:"Managerial", question:"Your project is behind schedule. How would you respond?", concepts:["prioritize","risks","communicate","deadline"]},
 {round:"Managerial", question:"A critical defect is discovered before release. What would you do?", concepts:["impact","test","escalate","rollback"]},
 {round:"HR", question:"Describe a mistake you made and what you learned.", concepts:["situation","task","action","result"]},
 {round:"HR", question:"Describe a time you helped a teammate overcome a challenge.", concepts:["situation","task","action","result"]},
 {round:"HR", question:"Describe how you handled constructive feedback.", concepts:["situation","task","action","result"]}
];
export function coach(answer, concepts){
 const words=new Set(answer.toLowerCase().match(/\b\w+\b/g)||[]);
 return {mentioned:concepts.filter(x=>words.has(x)), revise:concepts.filter(x=>!words.has(x))};
}
export function advance(state,answer){
 if(state.index>=scenarios.length || !answer.trim()) return state;
 return {...state,index:state.index+1,answers:[...state.answers,{answer:answer.trim(),...coach(answer,scenarios[state.index].concepts)}]};
}

