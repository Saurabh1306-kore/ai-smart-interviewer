const cues = [
 ["Situation", /\b(when|during|at the time|context|situation)\b/i, "Describe the context and challenge."],
 ["Task", /\b(responsible|assigned|goal|task|needed to|objective)\b/i, "Explain your responsibility or goal."],
 ["Action", /\b(I (created|implemented|led|organized|organised|decided|developed|worked|resolved|communicated|used|did|took|planned))\b/i, "Explain the specific steps you took."],
 ["Result", /\b(result|outcome|improved|reduced|increased|achieved|learned|successfully)\b/i, "Describe the outcome and measurable impact if available."]
];
export default function StarCoaching({item}) {
 if(!/\b(tell me about|describe a time|give an example|example of|how did you|experience|situation)\b/i.test(item.question || "")) return null;
 return <section className="subpanel"><h3>STAR structure coaching</h3><p className="muted">Keyword-based writing cues, not a validated assessment or part of your ML score.</p><ul className="tidy-list">{cues.map(([name,pattern,tip])=><li key={name}><strong>{name}: </strong>{pattern.test(item.candidate_answer || "") ? "Possible cue detected. " : "No obvious cue detected. "}{tip}</li>)}</ul></section>;
}
