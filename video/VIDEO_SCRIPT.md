# Video script: Wailing Tree (Kiroween)

Total 2:26. Play `wailing_tree_demo.mp4` with the sound off and read each line when its time range starts. Record one take of your voice (phone or Windows Voice Recorder is fine), then run:

`python C:\Users\amala\hackathons-dec2026\_video\mux.py C:\Users\amala\hackathons-dec2026\kiroween\wailing-tree\video\wailing_tree_demo.mp4 <your-audio-file>`

**[0:00-0:17]** When the power or the internet goes down, the group chat goes quiet. Scout troops, schools and churches used to pass urgent news with a phone tree: one person calls three, and each of them calls three more. Wailing Tree brings that back, and checks that it actually works.

**[0:17-0:29]** Here's a made up troop of 24 people. Four of them can't make calls, because they're kids or have no phone of their own.

**[0:29-0:45]** I set how many calls each person makes, here three. Wailing Tree plans who calls whom so everyone hears in the fewest rounds of calls. The four who can't call only receive calls.

**[0:45-0:55]** Change it to four calls each, and the whole plan is redone instantly.

**[0:55-1:23]** Now a practice run, called a drill. One in five people don't pick up. Watch Riley. Riley doesn't answer, so everyone Riley was supposed to call would never hear. But every caller has a backup from a different part of the tree, and the backup calls Riley's list. That's the teal. Everyone hears within 15 minutes, except the four who didn't pick up themselves.

**[1:23-1:36]** Then everyone gets a printed card: who calls you, who you call, who covers if someone doesn't answer, and to call the coordinator back once your list is done.

**[1:36-1:58]** I built it with Kiro. The rules of a phone tree went into Kiro's steering files, and each feature became a spec: requirements, a design, then a task list Kiro worked through. Each rule, like one missed call never cuts anyone off, became a property based test, which throws hundreds of random groups at the code to try to break it.

**[1:58-2:16]** Those tests caught three real bugs. The worst: if nobody picks up, only the coordinator should have the message, but the app said some people heard it anyway. The test boiled it down to a six person example, Kiro fixed it, and that example is now a permanent test.

**[2:16-2:26]** No accounts, no backend, and the roster never leaves your browser. Wailing Tree: a phone tree that checks itself.
