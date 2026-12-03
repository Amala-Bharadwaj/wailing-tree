---
inclusion: fileMatch
fileMatchPattern: ["src/ui/**/*", "src/print/**/*", "**/*.css"]
---
# Wailing Tree UI rules

- The spooky layer serves the function. The tree is a dead, bare tree whose branches light up as the wail passes along them in a drill; members who are missed stay dark. Nothing decorative moves when no drill is running.
- Palette: near-black background, bone-white text, one accent (lantern amber) for "reached", one cold accent (ghost teal) for "called by backup", desaturated grey for "missed". All text meets WCAG AA contrast.
- Respect `prefers-reduced-motion`: drills then step through call waves without animation.
- Every interactive control works by keyboard and has a visible focus ring.
- Print cards are plain: black on white, no background images, large readable type, one card per member, fits a wallet-sized cut line. Halloween styling never appears in print output.
- Copy is plain English. Flavour text may appear in headings only, never in instructions or on cards.
