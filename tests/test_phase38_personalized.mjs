import test from 'node:test';import assert from 'node:assert/strict';import {plan,coverage,matchingTopics} from '../frontend/src/pages/personalizedLogic.mjs';
const base={have:['Python'],need:['Python','SQL'],projects:'Robot',experience:'Internship',difficulty:'Advanced'};
test('gap only',()=>assert.deepEqual(plan({...base,focus:'gap'}).map(x=>x.skill),['SQL']));
test('resume prompts and coverage',()=>{const r=plan({...base,focus:'resume'});assert.equal(r.length,3);assert.equal(coverage(r,{0:'answer'}).answered,1);assert.deepEqual(coverage(r,{0:'answer'}).covered,['Python']);});
test('topic matching',()=>assert.deepEqual(matchingTopics(['Python basics','Java'],['Python']),['Python basics']));
