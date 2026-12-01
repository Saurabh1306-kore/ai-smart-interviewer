// Run with Playwright installed in an external temporary directory.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({headless:true});
try {
 const context=await browser.newContext(); const page=await context.newPage();
 const base=process.env.TEST_FRONTEND||"http://127.0.0.1:4173";
 await page.goto(base); await page.getByRole("heading",{name:"Sign in",exact:true}).waitFor({timeout:30000});
 assert.equal(await page.locator('input[type=password]').count(),1);
 await page.goto(base+"/portfolio"); await page.getByRole("heading",{name:"Sign in",exact:true}).waitFor();
 await page.goto(base+"/admin"); await page.getByRole("heading",{name:"Sign in",exact:true}).waitFor();
 const api=process.env.TEST_BACKEND||"http://127.0.0.1:8000";
 for(const path of ["/api/accounts/me","/api/dashboard/history","/api/admin/stats","/api/gamification"]){const r=await context.request.get(api+path); assert.equal(r.status(),401,path);}
 const health=await context.request.get(api+"/api/health"); assert.equal(health.status(),200); assert.equal(health.headers()["x-frame-options"],"DENY"); assert.equal(health.headers()["cache-control"],"no-store");
 console.log("Browser login gate, protected routes and API headers passed");
} finally {await browser.close();}
