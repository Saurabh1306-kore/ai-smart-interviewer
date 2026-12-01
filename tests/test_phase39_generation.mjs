import test from 'node:test';import assert from 'node:assert/strict';import {topics,generate,adapt} from '../frontend/src/pages/questionGeneration.mjs';
test('seven roles and unique prompts',()=>{for(const [r,ts] of Object.entries(topics)){const q=generate(r,ts[0],'Advanced','All');assert.equal(q.length,8);assert.equal(new Set(q.map(x=>x.question)).size,8);}});
test('type and limit',()=>assert.equal(generate('Python Developer','Python','Beginner','Scenario',1).length,1));
test('adaptive bounds',()=>{assert.equal(adapt('Advanced','easy'),'Advanced');assert.equal(adapt('Intermediate','hard'),'Beginner');});
