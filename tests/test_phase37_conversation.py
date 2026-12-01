import unittest
from backend.services.conversation import conversation, transition
class ConversationTests(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(conversation([])['turns'],[])
    def test_transcript(self):
        result=conversation([dict(question='Q',candidate_answer='A',topic='T')])
        self.assertEqual(result['topic_counts'],{'T':1})
        self.assertEqual(result['brief_answers'],1)
    def test_transition(self):
        self.assertIn('related concept',transition('missing concepts',1,'friendly'))
    def test_opposition(self):
        rows=[dict(question='Q',candidate_answer=x,topic='T') for x in ['Python is compiled.','Python is not compiled.']]
        self.assertEqual(len(conversation(rows)['possible_inconsistencies']),1)
