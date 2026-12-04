const tab = (page, name) => page.getByRole("button", { name, exact: true }).first().click();
const gh = "https://github.com/Amala-Bharadwaj/wailing-tree/blob/main/";

export default {
  title: "Wailing Tree (Kiroween)",
  root: "../dist",
  base: "/",
  settle: 2000,
  scenes: [
    {
      seconds: 17,
      say: "When the power or the internet goes down, the group chat goes quiet. Scout troops, schools and churches used to pass urgent news with a phone tree: one person calls three, and each of them calls three more. Wailing Tree brings that back, and checks that it actually works.",
      action: async page => { await page.waitForTimeout(3000); },
    },
    {
      seconds: 12,
      say: "Here's a made up troop of 24 people. Four of them can't make calls, because they're kids or have no phone of their own.",
      action: async page => {
        await page.getByRole("button", { name: "Load demo roster" }).click();
        await page.waitForTimeout(2500);
        await page.mouse.wheel(0, 900);
      },
    },
    {
      seconds: 16,
      say: "I set how many calls each person makes, here three. Wailing Tree plans who calls whom so everyone hears in the fewest rounds of calls. The four who can't call only receive calls.",
      action: async page => { await page.mouse.wheel(0, -2000); await tab(page, "Tree"); await page.waitForTimeout(1500); await page.mouse.wheel(0, 450); },
    },
    {
      seconds: 10,
      say: "Change it to four calls each, and the whole plan is redone instantly.",
      action: async page => {
        const k = page.locator('input[type="range"]').first();
        await k.focus(); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(4000);
        await page.keyboard.press("ArrowLeft");
      },
    },
    {
      seconds: 28,
      say: "Now a practice run, called a drill. One in five people don't pick up. Watch Riley. Riley doesn't answer, so everyone Riley was supposed to call would never hear. But every caller has a backup from a different part of the tree, and the backup calls Riley's list. That's the teal. Everyone hears within 15 minutes, except the four who didn't pick up themselves.",
      action: async page => {
        await page.mouse.wheel(0, -2000); await tab(page, "Drill"); await page.waitForTimeout(1200);
        await page.getByRole("button", { name: "Run drill", exact: true }).click();
        await page.waitForTimeout(1500); await page.mouse.wheel(0, 350);
        await page.waitForTimeout(13000); await page.mouse.wheel(0, 500);
      },
    },
    {
      seconds: 13,
      say: "Then everyone gets a printed card: who calls you, who you call, who covers if someone doesn't answer, and to call the coordinator back once your list is done.",
      action: async page => { await page.mouse.wheel(0, -3000); await tab(page, "Print"); await page.waitForTimeout(5000); await page.mouse.wheel(0, 400); },
    },
    {
      seconds: 22,
      say: "I built it with Kiro. The rules of a phone tree went into Kiro's steering files, and each feature became a spec: requirements, a design, then a task list Kiro worked through. Each rule, like one missed call never cuts anyone off, became a property based test, which throws hundreds of random groups at the code to try to break it.",
      action: async page => { await page.goto(gh + ".kiro/specs/call-tree-core/requirements.md"); await page.waitForTimeout(4000); await page.mouse.wheel(0, 700); await page.waitForTimeout(5000); await page.mouse.wheel(0, 700); },
    },
    {
      seconds: 18,
      say: "Those tests caught three real bugs. The worst: if nobody picks up, only the coordinator should have the message, but the app said some people heard it anyway. The test boiled it down to a six person example, Kiro fixed it, and that example is now a permanent test.",
      action: async page => { await page.goto(gh + "docs/KIRO_LOG.md"); await page.waitForTimeout(4000); await page.mouse.wheel(0, 600); await page.waitForTimeout(5000); await page.mouse.wheel(0, 700); },
    },
    {
      seconds: 10,
      say: "No accounts, no backend, and the roster never leaves your browser. Wailing Tree: a phone tree that checks itself.",
      action: async page => { await page.goBack(); await page.goBack(); await page.waitForTimeout(1500); await tab(page, "Drill"); },
    },
  ],
};
