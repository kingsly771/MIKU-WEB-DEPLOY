MIKU-MD — web pairing update
=============================

WHAT'S IN HERE
  index.js            → your project root (overwrites the current one)
  nexus/client.js      → nexus/ folder (overwrites the current one — this is
                          the gifted-baileys → @whiskeysockets/baileys swap,
                          nothing else in it changed)
  public/index.html    → public/ folder (the pairing page — unchanged from
                          what you already have, included so the whole
                          project drops in as one unit)

Extract this zip directly into your project root — the folder structure
matches, so it overwrites the three files in place.

BEFORE YOU RUN IT
  1. Swap the dependency:
       npm uninstall gifted-baileys
       npm install @whiskeysockets/baileys express

  2. Clear your session folder if you have one from a previous gifted-baileys
     run — the two packages expose the same API, but mixing an old session
     with the new package is a common source of confusing errors:
       rm -rf session

WHAT DIDN'T CHANGE
  Your pairing logic, event listeners, command handling, and everything else
  in nexus/client.js — only the require() on line 9 changed.
