import test from "node:test";
import assert from "node:assert/strict";
import {advance,scenarios,coach} from "../frontend/src/pages/roundLogic.mjs";
test("round sequence",()=>{let s={index:0,answers:[]};for(let i=0;i<6;i++)s=advance(s,"listen and communicate");assert.equal(s.index,6);assert.equal(s.answers.length,6);assert.equal(advance(s,"extra"),s);assert.equal(scenarios[3].round,"HR");});
test("empty answer",()=>{let s={index:0,answers:[]};assert.equal(advance(s,"  "),s);});
test("literal coaching",()=>{assert.deepEqual(coach("Listen",["listen","test"]),{mentioned:["listen"],revise:["test"]});});

