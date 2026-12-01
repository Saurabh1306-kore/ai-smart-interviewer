"""Lightweight conversational coaching; never changes ML scores."""
import re
from collections import Counter

def conversation(answers):
    turns=[]; flags=[]; topics=Counter(); short=0
    for i,a in enumerate(answers):
        text=str(a.get('candidate_answer','')); topic=str(a.get('topic','General'))
        topics[topic]+=1
        words=re.findall(r"\b\w+\b",text.lower()); short+=len(words)<8
        turns.append({'question':a['question'],'answer':text,'topic':topic})
        # Only flag explicit opposing claims about the same normalized phrase.
        for match in re.finditer(r"\b([a-z][a-z ]{2,40}?) (is not|is) ([a-z][a-z ]{1,40})(?=[.!?]|$)",text.lower()):
            subject,verb,predicate=match.groups(); key=(subject.strip(),predicate.strip())
            for j,b in enumerate(answers[:i]):
                opposite='is' if verb=='is not' else 'is not'
                if re.search(r'\b'+re.escape(key[0]+' '+opposite+' '+key[1])+r'(?=[.!?]|$)',str(b.get('candidate_answer','')).lower()):
                    flags.append({'first':j+1,'second':i+1,'claim':' '.join(key)}); break
    return {'turns':turns,'topic_counts':dict(topics),'brief_answers':short,'possible_inconsistencies':flags,'notice':'Heuristic coaching, not a factual contradiction detector or hiring assessment.'}

def transition(reason, count, personality):
    if not count: return {'friendly':'Welcome! Take your time.','challenging':'Begin with a precise explanation.'}.get(personality,'Welcome. Let us begin.')
    if 'missing' in reason.lower() or 'concepts' in reason.lower(): base='Let us explore a related concept.'
    elif 'follow-up' in reason.lower(): base='Let us go deeper into this topic.'
    else: base='Let us move to the next question.'
    return {'friendly':'Thank you for your response. '+base,'challenging':'Be specific and support your explanation. '+base}.get(personality,base)
