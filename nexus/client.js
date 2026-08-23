// 🌸 MIKU - CLIENT DE CONNEXION (Miku Land Edition)

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const chalk = require('chalk');
const fs = require('fs');
const path = require('path');
const config = require('../config');

const { messageHandler } = require('./handler');
const { monitorMessage, monitorGroupUpdate } = require('./monitor'); 
const { getSettings } = require('../lib/database');
const { styleText } = require('../lib/functions');
const { BORDERS } = require('../lib/borders');
const { getImage } = require('../lib/mikuImages');

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState(config.sessionName);
    const { version } = await fetchLatestBaileysVersion();
    
    console.log(chalk.magenta(`🌸 Lancement de ${config.botName} - Miku Land...`));

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: !config.pairingCode,
        browser: ["Ubuntu", "Chrome", "20.0.04"],
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "fatal" })),
        },
        markOnlineOnConnect: true,
        generateHighQualityLinkPreview: true,
        syncFullHistory: false,
        keepAliveIntervalMs: 30000,
        defaultQueryTimeoutMs: 60000,
        retryRequestDelayMs: 250,
        getMessage: async (key) => { return undefined }
    });

    // 🔗 PAIRING CODE
    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            let phoneNumber = config.phoneNumber?.replace(/[^0-9]/g, '');
            if (!phoneNumber) {
                console.log(chalk.red("❌ Aucun numéro de pairing défini !"));
                return;
            }
            console.log(chalk.yellow(`⏳ Demande de pairing pour : ${phoneNumber}`));
            try {
                let code = await sock.requestPairingCode(phoneNumber);
                code = code?.match(/.{1,4}/g)?.join("-") || code;
                console.log(chalk.green(`\n✅ CODE DE JUMELAGE : ${code}\n`));
            } catch (e) {
                console.log(chalk.red("❌ Erreur pairing:", e.message));
            }
        }, 4000);
    }

    // 🔄 CONNEXION
    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        
        if (connection === 'close') {
            const statusCode = lastDisconnect.error?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
            
            console.log(chalk.yellow(`Connexion fermée (Code: ${statusCode}), Reconnexion: ${shouldReconnect}`));
            
            if (statusCode === DisconnectReason.loggedOut) {
                console.log(chalk.red("⛔ Session invalide. Nettoyage et arrêt."));
                try { fs.rmSync(config.sessionName, { recursive: true, force: true }); } catch (e) {}
                process.exit(1);
            }
            if (shouldReconnect) setTimeout(connectToWhatsApp, 3000);

        } else if (connection === 'open') {
            console.log(chalk.green('✅ MIKU connectée à WhatsApp !'));

            // Message de connexion
            const settings = getSettings();
            const botName = settings.botName || config.botName;
            const prefix = settings.prefix || config.prefix;
            
            let pluginCount = 0;
            const pluginDir = path.join(__dirname, '../plugins');
            if (fs.existsSync(pluginDir)) {
                fs.readdirSync(pluginDir).forEach(cat => {
                    const catPath = path.join(pluginDir, cat);
                    if (fs.lstatSync(catPath).isDirectory()) {
                        fs.readdirSync(catPath).filter(f => f.endsWith('.js')).forEach(file => {
                            try {
                                const plugin = require(path.join(catPath, file));
                                if (Array.isArray(plugin)) pluginCount += plugin.length;
                                else if (plugin.name) pluginCount++;
                            } catch (e) {}
                        });
                    }
                });
            }

            const caption = 
                `${BORDERS.top}\n` +
                `${BORDERS.row}  🌸 *MIKU EN LIGNE !*\n` +
                `${BORDERS.row}  Bot communautaire Miku Land\n` +
                `${BORDERS.bot}\n\n` +
                `${BORDERS.sep3}\n\n` +
                `${BORDERS.diamond} *Bot* : ${botName}\n` +
                `${BORDERS.diamond} *Propriétaire* : ${config.ownerName}\n` +
                `${BORDERS.diamond} *Préfixe* : ${prefix}\n` +
                `${BORDERS.diamond} *Plugins* : ${pluginCount}\n\n` +
                `${BORDERS.sep1}\n` +
                `> ${styleText(`tape ${prefix}menu pour commencer`)}\n\n` +
                `> _Miku Land ${BORDERS.flower} Prête !_ 🌸`;

            // Image de démarrage locale (miku4 glitch dark)
            const startupImg = getImage('startup', true);

            const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

            if (startupImg) {
                await sock.sendMessage(botJid, {
                    image: startupImg,
                    caption: caption
                });
            } else {
                await sock.sendMessage(botJid, { text: caption });
            }
        }
    });

    sock.ev.on('creds.update', saveCreds);

    // 📩 MESSAGES
    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg) return;

        if (msg.key.remoteJid === 'status@broadcast' && !msg.key.fromMe) {
            try {
                const settings = getSettings();
                const participant = msg.key.participant;
                if (!participant) return;

                if (settings.autostatusview) {
                    await sock.readMessages([msg.key]);
                }
                if (settings.autostatusreact) {
                    const delay = Math.floor(Math.random() * (3000 - 1000 + 1)) + 1000;
                    setTimeout(async () => {
                        try {
                            await sock.sendMessage('status@broadcast', { 
                                react: { text: '💚', key: msg.key } 
                            }, { statusJidList: [participant] });
                        } catch (reactErr) {}
                    }, delay); 
                }
            } catch (statusErr) {}
            return;
        }

        if (m.type === 'notify') {
           const settings = getSettings();
           const chatId = msg.key.remoteJid;

           if (settings.autotyping) {
               await sock.sendPresenceUpdate('composing', chatId);
               setTimeout(() => sock.sendPresenceUpdate('paused', chatId), 5000);
           } else if (settings.autorecord) {
               await sock.sendPresenceUpdate('recording', chatId);
               setTimeout(() => sock.sendPresenceUpdate('paused', chatId), 5000);
           }

           await monitorMessage(sock, m);
           await messageHandler(sock, m);
        }
    });

    // 👥 GROUPES
    sock.ev.on('group-participants.update', async (update) => {
        await monitorGroupUpdate(sock, update);
    });

    return sock;
}

module.exports = { connectToWhatsApp };
