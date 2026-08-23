MIKU-MD — remaining gifted-baileys → @whiskeysockets/baileys fixes
=====================================================================

WHY THIS BUNDLE EXISTS
  The first swap only changed nexus/client.js. It turns out 6 other files
  import gifted-baileys directly and independently — completely separate
  require() calls that the first fix never touched. Since gifted-baileys
  is uninstalled now, every one of these was failing at startup, silently
  caught and logged by loadPlugins(), then skipped.

  That's *why* .miku's menu died after the reaction: menu.js re-requires
  every plugin file to build its category list, hits one of these broken
  ones again, and this time nothing catches it.

WHAT'S IN HERE (7 files, all with the exact same one-line change —
require('gifted-baileys') → require('@whiskeysockets/baileys') —
nothing else touched in any of them):

  nexus/client.js               (already sent before, included again for completeness)
  lib/mediaUpload.js
  plugins/group/gstatus.js
  plugins/media/tools.js
  plugins/media/storage.js
  plugins/tools/sticker.js
  plugins/tools/viewonce.js

Extract into your project root — folder structure matches, so it
overwrites all 7 files in place.

AFTER EXTRACTING
  No new npm commands needed — @whiskeysockets/baileys is already
  installed from the first swap. Just redeploy.

WHAT THIS SHOULD FIX
  - .miku menu should now display (the re-require loop won't hit a
    dead module anymore)
  - Any command that touches sticker.js, viewonce.js, gstatus.js,
    media/tools.js, media/storage.js, or mediaUpload.js should work
    now too — they were all silently broken the same way, whether or
    not you'd tested them yet.

If your startup log still shows any "Erreur chargement <file>.js:"
line after this, that's a different, unrelated file — paste it and
I'll check that one specifically.
