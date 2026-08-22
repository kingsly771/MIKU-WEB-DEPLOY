// 🎁 Plugin: GIVE - Donner des pièces (Style Miku Land)
const { giveCoins } = require('../../lib/economy');
const { isOwner, isSudo, normalizeJid } = require('../../lib/authHelper');
const { BORDERS, box } = require('../../lib/borders');
const { getImage } = require('../../lib/mikuImages');
const config = require('../../config');

module.exports = {
    name: 'give',
    aliases: ['donner', 'reward'],
    category: 'economy',
    description: 'Donner des pièces à un membre (Admin)',
    usage: '.give @membre <montant>',
    groupOnly: false,
    ownerOnly: false,
    adminOnly: false,

    execute: async (sock, message, args, msgOptions) => {
        const chatId = message.key.remoteJid;
        const sender = message.key.participant || chatId;
        const cur = config.economy.currency;

        // ── Vérification permissions ──────────────────────────────
        if (!isOwner(sock, message) && !isSudo(sender)) {
            return sock.sendMessage(chatId, {
                text: box(
                    `❌ ᴀᴄᴄÈs ʀᴇꜰᴜsÉ`,
                    [
                        `${BORDERS.arrow} Réservé à l'administration`,
                        `${BORDERS.arrow} de Miku Land.`,
                    ],
                    { footer: 'Miku Land ✿ Accès restreint' }
                )
            }, { quoted: message });
        }

        // ── Récupérer la cible ────────────────────────────────────
        const mentioned = message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const quotedSender = message.message?.extendedTextMessage?.contextInfo?.participant;
        const targetJid = mentioned[0] || quotedSender;

        if (!targetJid) {
            return sock.sendMessage(chatId, {
                text: box(
                    `❓ ᴜsᴀɢᴇ`,
                    [
                        `${BORDERS.arrow} .give @membre montant`,
                        `${BORDERS.note} Ex : .give @Jean 50`,
                    ],
                    { footer: 'Miku Land ✿ Aide' }
                )
            }, { quoted: message });
        }

        // ── Montant ───────────────────────────────────────────────
        const amount = parseInt(args.find(a => !a.includes('@') && !isNaN(parseInt(a))));
        if (!amount || amount <= 0) {
            return sock.sendMessage(chatId, {
                text: box(
                    `❌ ᴍᴏɴᴛᴀɴᴛ ɪɴᴠᴀʟɪᴅᴇ`,
                    [`${BORDERS.arrow} Ex : .give @Jean 50`],
                    { footer: 'Miku Land ✿ Erreur' }
                )
            }, { quoted: message });
        }

        // ── Donner les pièces ─────────────────────────────────────
        const newBalance = giveCoins(targetJid, amount);
        const targetNum = normalizeJid(targetJid);

        await sock.sendMessage(chatId, { react: { text: '🎁', key: message.key } });

        const caption = box(
            `🎁 ʀÉᴄᴏᴍᴘᴇɴsᴇ ᴇɴᴠᴏʏÉᴇ`,
            [
                `${BORDERS.flower} Membre : @${targetNum}`,
                ``,
                `${BORDERS.sep3}`,
                ``,
                `${cur} Pièces offertes : *+${amount}*`,
                `💼 Nouveau solde : *${newBalance}* pièces`,
            ],
            { footer: 'Merci pour votre participation à Miku Land ! 🌸' }
        );

        // Image miku7 (coeur kawaii) pour les récompenses
        const imgReward = getImage('reward');
        if (imgReward) {
            await sock.sendMessage(chatId, {
                image: imgReward,
                caption,
                mentions: [targetJid]
            }, { quoted: message });
        } else {
            await sock.sendMessage(chatId, {
                text: caption,
                mentions: [targetJid]
            }, { quoted: message });
        }
    }
};
