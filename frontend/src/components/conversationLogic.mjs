export function reply(kind, topic, answer) {
 const words=answer.trim().split(/\s+/).filter(Boolean).length;
 const subject=topic||"this topic";
 if(kind==="example") return `Describe a concrete example involving ${subject}. What happens and why?`;
 if(kind==="tradeoff") return `What is one limitation or trade-off involving ${subject}?`;
 if(kind==="structure") return words<8?"Start with a definition, then explain how it works and give an example.":"Organize your response into the main idea, mechanism and example.";
 if(kind==="review") return words===0?"Write a draft first.":`Your draft contains ${words} words. Check relevance, accuracy and a concrete example. Word count is not a quality score.`;
 return "Choose a coaching action.";
}
