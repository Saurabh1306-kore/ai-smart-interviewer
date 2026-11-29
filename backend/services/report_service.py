from io import BytesIO
from xml.sax.saxutils import escape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors

def build_report(data):
    buffer = BytesIO()
    styles = getSampleStyleSheet()
    styles['BodyText'].splitLongWords = 1
    story = []
    def add(value, style='BodyText'):
        value = ''.join(c for c in str(value) if c in '\n\t' or ord(c) >= 32)
        story.append(Paragraph(escape(value).replace('\n','<br/>'), styles[style]))
        story.append(Spacer(1, 5))
    s = data['session']
    add('AI Smart Interviewer', 'Title')
    add('Mock Interview Performance Report', 'Heading2')
    for label, key in [('Candidate','candidate_name'),('Job role','job_role'),('Mode','interview_mode'),('Status','status'),('Date (UTC)','created_at'),('Answers','answered_questions')]:
        add(f'{label}: {s.get(key)}')
    add(f"Estimated average: {s['average_score']}/100" if s['answered_questions'] else 'Estimated average: Not available (no answers)', 'Heading2')
    add(data['evaluation_notice'])
    add('Training data is synthetic; human validation is pending. Camera positioning does not affect scores.')
    add('Answer classification', 'Heading2')
    for label,count in data['label_distribution'].items(): add(f'{label}: {count}')
    add(f"Answers requiring review: {data['answers_requiring_review']}")
    add('Topic performance', 'Heading2')
    for t in data['topic_performance']: add(f"{t['topic']}: {t['average_score']}/100 ({t['questions_answered']} answers)")
    add('Detailed answer review', 'Heading2')
    for i,a in enumerate(data['answers'],1):
        add(f"Q{i}. {a['question']}", 'Heading3')
        add(f"Topic: {a['topic']} | Difficulty: {a['difficulty']}")
        add('Candidate answer: '+a['candidate_answer'])
        add('Reference answer: '+a['reference_answer'])
        add(f"Estimated score: {a['predicted_score']}/100 | Prediction: {a['predicted_label']} | Voting: {a['voting_label']}")
        if a['review_required']: add('Human review recommended.')
        for suggestion in a['feedback'].get('suggestions',[]): add('Suggestion: '+str(suggestion))
    def footer(canvas, doc):
        canvas.setFont('Helvetica',9)
        canvas.setFillColor(colors.grey)
        canvas.drawString(42,25,'AI Smart Interviewer | Experimental ML estimates')
        canvas.drawRightString(A4[0]-42,25,str(doc.page))
    SimpleDocTemplate(buffer,pagesize=A4,leftMargin=42,rightMargin=42,topMargin=42,bottomMargin=42).build(story,onFirstPage=footer,onLaterPages=footer)
    return buffer.getvalue()
