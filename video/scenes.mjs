const tab = (page, name) => page.getByRole("button", { name, exact: true }).first().click();
const gh = "https://github.com/Amala-Bharadwaj/wailing-tree/blob/main/";

export default {
  title: "Wailing Tree (Kiroween)",
  root: "../dist",
  base: "/",
  settle: 2000,
  scenes: [
    {
      seconds: 15,
      say: "When the power goes out or a storm hits, the group chat goes quiet. Scout troops, schools and churches used to pass urgent news with a phone tree. Wailing Tree brings the phone tree back, and checks that it actually works.",
      action: async page => { await page.waitForTimeout(3000); },
    },
    {
      seconds: 12,
      say: "Here's a fictional troop of 24 people. Four of them can't make calls, because they have no landline or they're kids.",
      action: async page => {
        await page.getByRole("button", { name: "Load demo roster" }).click();
        await page.waitForTimeout(2500);
        await page.mouse.wheel(0, 900);
      },
    },
    {
      seconds: 16,
      say: "I pick how many calls each person makes, here three. Wailing Tree builds the shallowest tree it can: three waves of calls to reach everyone, and the people who can't call are always at the ends.",
      action: async page => { await page.mouse.wheel(0, -2000); await tab(page, "Tree"); await page.waitForTimeout(1500); await page.mouse.wheel(0, 450); },
    },
    {
      seconds: 10,
      say: "Allow four calls each, and the tree gets wider and shallower.",
      action: async page => {
        const k = page.locator('input[type="range"]').first();
        await k.focus(); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(4000);
        await page.keyboard.press("ArrowLeft");
      },
    },
    {
      seconds: 24,
      say: "Now a drill. One in five people don't pick up. Watch Riley: Riley misses the call, so everyone below Riley would never hear. But every caller has a backup outside their own branch, and the backup calls Riley's list. That's the teal. Fifteen minutes, and four people missed.",
      action: async page => {
        await page.mouse.wheel(0, -2000); await tab(page, "Drill"); await page.waitForTimeout(1200);
        await page.getByRole("button", { name: "Run drill", exact: true }).click();
        await page.waitForTimeout(1500); await page.mouse.wheel(0, 350);
        await page.waitForTimeout(13000); await page.mouse.wheel(0, 500);
      },
    },
    {
      seconds: 13,
      say: "Then everyone gets a card: who calls you, who you call, who covers if someone doesn't answer, and who to call back when you're done. It prints in plain black and white.",
      action: async page => { await page.mouse.wheel(0, -3000); await tab(page, "Print"); await page.waitForTimeout(5000); await page.mouse.wheel(0, 400); },
    },
    {
      seconds: 20,
      say: "I built it with Kiro. Steering files hold the rules of a phone tree. Each feature is a spec: requirements in EARS form, then a design, then tasks. Every rule, like no one is cut off by a single missed call, became a property based test.",
      action: async page => { await page.goto(gh + ".kiro/specs/call-tree-core/requirements.md"); await page.waitForTimeout(4000); await page.mouse.wheel(0, 700); await page.waitForTimeout(5000); await page.mouse.wheel(0, 700); },
    },
    {
      seconds: 18,
      say: "Those property tests caught three real problems during the build. The nastiest: in a drill where nobody answers, people were still being reached. The test shrank it to a tiny example, Kiro fixed it, and it's pinned as a regression test.",
      action: async page => { await page.goto(gh + "docs/KIRO_LOG.md"); await page.waitForTimeout(4000); await page.mouse.wheel(0, 600); await page.waitForTimeout(5000); await page.mouse.wheel(0, 700); },
    },
    {
      seconds: 10,
      say: "No accounts, no backend, and the roster never leaves your browser. Wailing Tree: a phone tree that checks itself.",
      action: async page => { await page.goBack(); await page.goBack(); await page.waitForTimeout(1500); await tab(page, "Drill"); },
    },
  ],
};
