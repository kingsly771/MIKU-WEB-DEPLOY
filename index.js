// 🌸 MIKU - POINT D'ENTRÉE (Miku Land Edition)

const { connectToWhatsApp } = require('./nexus/client');
const { loadPlugins } = require('./nexus/handler');
const config = require('./config');
const fs = require('fs-extra');

// Créer les dossiers nécessaires
fs.ensureDirSync('./database');
fs.ensureDirSync('./session');

/* ════════════════════════════════════════════════════════════════
   🌐 WEB LAYER (added) — everything above this block is untouched.
   It runs next to the bot and only reaches it through `sock`, the
   same object connectToWhatsApp() already returned before this file
   was changed. Nothing in nexus/client.js, nexus/handler.js, or any
   plugin was modified to add this.
   ════════════════════════════════════════════════════════════════ */
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Set once connectToWhatsApp() resolves, in start() below.
let activeSock = null;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (_req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/get-code', async (req, res) => {
    try {
        const phoneNumber = String(req.body?.phoneNumber || '').replace(/[^0-9]/g, '');

        if (!phoneNumber) {
            return res.status(400).json({ success: false, error: 'Enter a valid phone number, digits only.' });
        }
        if (!activeSock) {
            return res.status(503).json({ success: false, error: 'Bot is still starting up — try again in a few seconds.' });
        }
        if (activeSock.authState?.creds?.registered) {
            return res.status(409).json({ success: false, error: 'This session is already linked to a number.' });
        }

        // Same sock.requestPairingCode() your existing auto-pairing
        // logic already calls — just triggered on demand here, for
        // whichever number is typed into the page.
        const rawCode = await activeSock.requestPairingCode(phoneNumber);
        const code = rawCode?.match(/.{1,4}/g)?.join('-') || rawCode;

        return res.json({ success: true, code });
    } catch (err) {
        console.error('Pairing code error:', err.message);
        return res.status(500).json({ success: false, error: "WhatsApp rejected that request. Double-check the number and try again." });
    }
});

app.listen(PORT, () => {
    console.log(`🌐 Pairing page running → http://localhost:${PORT}`);
});
/* ════════════════════════════════════════════════════════════════ */

async function start() {
    try {
        console.log(`\n🌸 =============================== 🌸`);
        console.log(`    ${config.botName} - Miku Land Bot`);
        console.log(`    Communauté : ${config.communityName}`);
        console.log(`🌸 =============================== 🌸\n`);

        // 1. Charger les plugins
        loadPlugins();

        // 2. Se connecter
        activeSock = await connectToWhatsApp();

    } catch (e) {
        console.error("Erreur critique:", e);
        process.exit(1);
    }
}

start();
