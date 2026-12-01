import test from "node:test";import assert from "node:assert/strict";import {htmlDocument,summarizeLocal} from "../frontend/src/services/portfolioLogic.mjs";
test("escape export",()=>{assert.ok(!htmlDocument([["x","<script>alert(1)</script>"]]).includes("<script>"))});
test("distinct passed challenges",()=>assert.equal(summarizeLocal([{id:1,total:3,passed:3},{id:1,total:3,passed:3},{id:2,total:3,passed:1}]).coding,1));
test("empty data",()=>assert.equal(summarizeLocal().assessments,0));
