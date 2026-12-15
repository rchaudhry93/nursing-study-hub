// Run against the synthetic Convika build. Intercept every request locally.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const preview = path.resolve(process.argv[2] || ".review/ross-preview.html");
const url = "https://synthetic.invalid/";
const round = "priority-reservoir-empties";

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const delayed of [false,true]) {
      const page = await browser.newPage({serviceWorkers:"block"});
      page.setDefaultTimeout(6000);
      await page.route("**/*", route => route.request().url().split("#")[0] === url
        ? route.fulfill({path:preview}) : route.abort());
      await page.addInitScript(wait => {
        if (window !== top) return;
        const gate = new Promise(resolve => { window.releaseSession = resolve; });
        window.__NSH_TEST_ADAPTER__ = {
          init:async () => ({ok:true}), isAvailable:()=>true,
          onAuthStateChange:()=>()=>{},
          async getSession() {
            if (wait) await gate;
            return {ok:true,user:{id:"11111111-1111-4111-8111-111111111111",email:"test@example.invalid"}};
          },
          fetchArcadeProgress:async()=>({ok:true,rows:[]})
        };
      }, delayed);
      await page.goto(url + "#arcade?round=" + round + "&returnResult=synthetic-1");
      if (delayed) {
        await page.waitForFunction(() => document.querySelector("#arcade-frame").contentWindow
          .__nshArcadeHooks?.getCurrentState().screen === "play");
        await page.evaluate(() => window.releaseSession());
      }
      await page.waitForFunction(() => {
        const state = document.querySelector("#arcade-frame").contentWindow.__nshArcadeHooks?.getCurrentState();
        return state?.progressMode === "account" && state.screen === "play";
      });
      assert.equal(await page.locator("#header-back").getAttribute("href"),"#diagnostic-assessment?result=synthetic-1");
      await page.locator("#header-back").click();
      await page.waitForURL(url+"#diagnostic-assessment?result=synthetic-1");
      await page.close();
    }
    console.log("PASS signed-in Arcade route and diagnostic return");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
