export const sections = ["Education", "Skills", "Projects", "Experience", "Certifications"];
export function analyzeSections(text) {
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 return sections.map(name=>({name, found:new RegExp("\\b"+name+"\\b","i").test(text), heading:lines.some(x=>x.replace(/[:\s]+$/g,"").toLowerCase()===name.toLowerCase())}));
}
export function compare(have, need) {
 const matched=need.filter(x=>have.includes(x));
 return {matched, missing:need.filter(x=>!have.includes(x)), coverage:need.length?Math.round(100*matched.length/need.length):null};
}
export function prompts(have, text) {
 if(!text.trim())return [];
 return [...have.slice(0,8).map(x=>`Describe a practical use of ${x} in your work or studies. What did you learn?`),"Describe a project you completed. What was your contribution, design choice and result?","Describe a difficult problem you encountered and how you resolved it.","Tell me about a time you collaborated with others. Use Situation, Task, Action and Result."];
}
