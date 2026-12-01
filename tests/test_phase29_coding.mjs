import test from "node:test";import assert from "node:assert/strict";import {challenges,passed} from "../frontend/src/pages/codingBank.mjs";
test("unique challenge ids",()=>assert.equal(new Set(challenges.map(c=>c.id)).size,9));
test("three cases per challenge",()=>assert.ok(challenges.every(c=>c.cases.length===3)));
test("output comparison",()=>{assert.ok(passed("5\r\n","5"));assert.ok(!passed("6","5"));});

