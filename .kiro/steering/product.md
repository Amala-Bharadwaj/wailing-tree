---
inclusion: always
---
# Product: Wailing Tree

Drafted with Claude Code as a starting point; edited and owned by the author.

Wailing Tree brings back the phone tree (the telephone calling chain that schools, churches, scout troops and offices used before group chats) as a free web app that builds the tree for you and checks that it still works when people do not answer.

## Users
- A volunteer coordinator for a small group of 10 to 80 people: a class parent rep, scout leader, mutual-aid organizer, faith-community volunteer lead, or a small office running a business-continuity call tree.
- Some members have no smartphone or no reliable data, and the moments that need a call-out (power cuts, storms, school closures) are the moments group chats and apps fail.

## Problem
Paper phone trees are drawn by hand. Nobody checks how deep they are, who has too many calls to make, or what happens when one person does not pick up: everyone below that person silently never hears the message.

## What the app does
1. Takes a roster (name, phone, whether the person can act as a caller, optional note) typed in or pasted as CSV.
2. Builds a call tree with a maximum number of calls per caller, as shallow as possible.
3. Gives every caller a backup, so that if anyone does not answer, their list is still called.
4. Prints one card per member: who calls you, who you call, and what to do if someone does not answer.
5. Runs a drill: a simulated call-out where some people do not answer, showing how long the message takes to reach everyone and who is missed.

## Non-goals
- It never places calls or sends SMS, has no backend, no accounts, and needs no API keys.
- Roster data stays in the browser (localStorage and file export). Demo rosters use fictional names and 555-01xx numbers only.

## Tone
Halloween framing (the banshee wails to warn the household) lives in the visuals. Instructions, cards and numbers stay plain and literal.
