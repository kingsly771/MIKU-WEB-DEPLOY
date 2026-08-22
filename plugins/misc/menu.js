// 🌸 Plugin: MENU (Miku Land Edition — images locales + BGM)
const fs = require('fs');
const path = require('path');
const config = require('../../config');
const { getSettings } = require('../../lib/database');
const { styleText, formatUptime } = require('../../lib/functions');
const { t } = require('../../lib/language');
const { getUser } = require('../../lib/economy');
const { BORDERS } = require('../../lib/borders');
const { sendBgm } = require('../../lib/mikuBgm');
const { getImage } = require('../../lib/mikuImages');

const CATEGORY_ICONS = {
    economy: '💰', misc: '🎮', group: '👥', owner: '🔐',
    download: '📥', ai: '🤖', tools: '🛠️', anime: '🎌',
    media: '📸', textmaker: '✏️',
};
const CATEGORY_LABELS = {
    economy: 'économie', misc: 'divers', group: 'groupe', owner: 'propriétaire',
    download: 'téléchargement', ai: 'intelligence artificielle', tools: 'outils',
    anime: 'animé', media: 'médias', textmaker: 'texte créatif',
};

module.exports = {
    name: 'miku',
    aliases: [],
    category: 'misc',
    description: 'Affiche le menu de Miku Land',
    usage: '.menu',
    groupOnly: false,
    ownerOnly: false,
    adminOnly: false,

    execute: async (client, message, args, msgOptions) => {
        await client.sendMessage(message.key.remoteJid, { react: { text: "🌸", key: message.key } });

        const chatId = message.key.remoteJid;
        const settings = getSettings();
        const prefix = settings.prefix || config.prefix;
        const botName = settings.botName || config.botName;
        const username = message.pushName || "Membre";

        const sender = message.key.participant || chatId;
        const userData = getUser(sender);
        const balance = userData.balance || 0;
        const cur = config.economy.currency;

        // ── IMAGE LOCALE ALÉATOIRE (menu) ────────────────────────
        const imgBuffer = getImage('menu');

        const pluginsDir = path.join(__dirname, '../../plugins');
        const categories = fs.readdirSync(pluginsDir);

        // ── EN-TÊTE ──────────────────────────────────────────────
        let caption =
            `${BORDERS.top}\n` +
            `${BORDERS.row}  🌸 *${botName}* 🌸\n` +
            `${BORDERS.row}  ${styleText('bienvenue')} *${username}* !\n` +
            `${BORDERS.bot}\n\n` +

            `${BORDERS.sep1}\n\n` +

            `${BORDERS.spark} ${styleText('uptime')} : ${formatUptime(process.uptime())}\n` +
            `${BORDERS.note}  ${styleText('préfixe')} : ${prefix}\n` +
            `${cur} ${styleText('solde')} : ${balance} pièces\n\n` +

            `${BORDERS.sep1}\n`;

        // ── CATÉGORIES ───────────────────────────────────────────
        categories.forEach(category => {
            const catPath = path.join(pluginsDir, category);
            if (fs.lstatSync(catPath).isDirectory()) {
                const files = fs.readdirSync(catPath).filter(f => f.endsWith('.js'));
                if (files.length > 0) {
                    const icon = CATEGORY_ICONS[category] || '📌';
                    const label = CATEGORY_LABELS[category] || category;
                    caption += `\n꒰ა ${icon} ${styleText(label)} ა꒱\n`;
                    files.forEach(file => {
                        const pluginModule = require(path.join(catPath, file));
                        const commands = Array.isArray(pluginModule) ? pluginModule : [pluginModule];
                        commands.forEach(plugin => {
                            if (plugin.name) {
                                caption += `${BORDERS.row}  ${BORDERS.arrow} ${prefix}${styleText(plugin.name)}\n`;
                            }
                        });
                    });
                }
            }
        });

        // ── PIED DE PAGE ─────────────────────────────────────────
        caption +=
            `\n${BORDERS.sep1}\n` +
            `${BORDERS.note} *BGM* s'active automatiquement 🎵\n` +
            `> _Miku Land ${BORDERS.flower} Communauté active & récompensée_ 🌸`;

        // ── ENVOI MENU AVEC IMAGE LOCALE ─────────────────────────
        if (imgBuffer) {
            await client.sendMessage(chatId, {
                image: imgBuffer,
                caption,
                ...msgOptions
            }, { quoted: null });
        } else {
            // Fallback texte si image non disponible
            await client.sendMessage(chatId, { text: caption }, { quoted: null });
        }

        // ── BGM APRÈS LE MENU ────────────────────────────────────
        sendBgm(client, chatId, message, BORDERS).catch(e =>
            console.error('[BGM] Erreur:', e.message)
        );
    }
};
