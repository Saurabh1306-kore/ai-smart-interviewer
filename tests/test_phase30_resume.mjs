import test from "node:test";import assert from "node:assert/strict";import {analyzeSections,compare,prompts} from "../frontend/src/pages/resumeLogic.mjs";
test("sections",()=>assert.equal(analyzeSections("Education:\nDegree")[0].heading,true));
test("coverage",()=>{assert.equal(compare(["Python"],["Python","SQL"]).coverage,50);assert.equal(compare([],[]).coverage,null);});
test("prompts",()=>{assert.equal(prompts([],"").length,0);assert.ok(prompts(["Python"],"Python")[0].includes("Python"));});
