# Video script: Wailing Tree (Kiroween)

Total 2:18. Play `wailing_tree_demo.mp4` with the sound off and read each line when its time range starts. Record one take of your voice (phone or Windows Voice Recorder is fine), then run:

`python C:\Users\amala\hackathons-dec2026\_video\mux.py C:\Users\amala\hackathons-dec2026\kiroween\wailing-tree\video\wailing_tree_demo.mp4 <your-audio-file>`

**[0:00-0:15]** When the power goes out or a storm hits, the group chat goes quiet. Scout troops, schools and churches used to pass urgent news with a phone tree. Wailing Tree brings the phone tree back, and checks that it actually works.

**[0:15-0:27]** Here's a fictional troop of 24 people. Four of them can't make calls, because they have no landline or they're kids.

**[0:27-0:43]** I pick how many calls each person makes, here three. Wailing Tree builds the shallowest tree it can: three waves of calls to reach everyone, and the people who can't call are always at the ends.

**[0:43-0:53]** Allow four calls each, and the tree gets wider and shallower.

**[0:53-1:17]** Now a drill. One in five people don't pick up. Watch Riley: Riley misses the call, so everyone below Riley would never hear. But every caller has a backup outside their own branch, and the backup calls Riley's list. That's the teal. Fifteen minutes, and four people missed.

**[1:17-1:30]** Then everyone gets a card: who calls you, who you call, who covers if someone doesn't answer, and who to call back when you're done. It prints in plain black and white.

**[1:30-1:50]** I built it with Kiro. Steering files hold the rules of a phone tree. Each feature is a spec: requirements in EARS form, then a design, then tasks. Every rule, like no one is cut off by a single missed call, became a property based test.

**[1:50-2:08]** Those property tests caught three real problems during the build. The nastiest: in a drill where nobody answers, people were still being reached. The test shrank it to a tiny example, Kiro fixed it, and it's pinned as a regression test.

**[2:08-2:18]** No accounts, no backend, and the roster never leaves your browser. Wailing Tree: a phone tree that checks itself.
