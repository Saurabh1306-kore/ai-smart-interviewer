import test from "node:test";
import assert from "node:assert/strict";
import {reply} from "../frontend/src/components/conversationLogic.mjs";
test("topic grounding",()=>assert.match(reply("example","Python",""),/Python/));
test("draft awareness",()=>{assert.match(reply("review","Python",""),/draft first/);assert.match(reply("review","Python","one two"),/2 words/)});
test("structure and tradeoff",()=>{assert.match(reply("structure","","short"),/definition/);assert.match(reply("tradeoff","SQL",""),/SQL/)});
