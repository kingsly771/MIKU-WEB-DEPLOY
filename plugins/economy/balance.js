// 💰 Plugin: BALANCE - Portefeuille (Miku Land — images locales)
const { getUser, giveCoins, getAll, normalizeId } = require('../../lib/economy');
const { isOwner, normalizeJid } = require('../../lib/authHelper');
const { BORDERS, box } = require('../../lib/borders');
const { saveRequest, getRequest, deleteRequest } = require('../../lib/store');
const { getImage } = require('../../lib/mikuImages');
const config = require('../../config');

const ADMIN_SPECIAL_BALANCE = '99900000055555444446666889999540000';
const donState = new Map();

module.exports = {
    name: 'balance',
    aliases: ['bal', 'portefeuille', 'coins'],
    category: 'economy',
    description: 'Voir votre solde de pièces',
    usage: '.balance',
    groupOnly: false,
    ownerOnly: false,
    adminOnly: false,

    execute: async (sock, message, args, msgOptions) => {
        await sock.sendMessage(message.key.remoteJid, { react: { text: '🌸', key: message.key } });

        const chatId = message.key.remoteJid;
        const sender = message.key.participant || chatId;
        const name = message.pushName || 'Membre';
        const user = getUser(sender);
        const cur = config.economy.currency;
        const today = new Date().toISOString().split('T')[0];
        const adminMode = isOwner(sock, message);

        const isToday = user.lastReset === today;
        const msgs = isToday ? (user.dailyMessages || 0) : 0;
        const rewarded = isToday ? user.dailyRewarded : false;
        const needed = config.economy.dailyMessages;
        const progressBar = buildBar(msgs, needed);

        if (adminMode) {
            // ── PORTEFEUILLE ADMIN ───────────────────────────────
            const senderNum = normalizeJid(sender);
            const allUsers = getAll();
            const memberList = Object.entries(allUsers)
                .filter(([id]) => id !== senderNum)
                .sort((a, b) => (b[1].balance || 0) - (a[1].balance || 0))
                .slice(0, 10);

            let listLines = [];
            if (memberList.length > 0) {
                listLines.push(`${BORDERS.sep2}`);
                listLines.push(`${BORDERS.spark} *Membres — répondez le numéro pour faire un don*`);
                listLines.push(``);
                memberList.forEach(([id, data], i) => {
                    const mName = data.name || id;
                    listLines.push(`  *${i + 1}.* ${mName} — ${cur} ${data.balance || 0}`);
                });
                listLines.push(``);
                listLines.push(`${BORDERS.note} Répondez *1*, *2*, *3*... puis le montant`);
            } else {
                listLines.push(`${BORDERS.sep2}`);
                listLines.push(`${BORDERS.note} Aucun membre enregistré pour l'instant.`);
            }

            const caption = box(
                `👑 ᴘᴏʀᴛᴇꜰᴇᴜɪʟʟᴇ ᴀᴅᴍɪɴ`,
                [
                    `${BORDERS.diamond} Nom : *${name}*`,
                    `${BORDERS.diamond} Statut : *Propriétaire Suprême*`,
                    ``,
                    `${cur} Solde : *${ADMIN_SPECIAL_BALANCE}* pièces`,
                    `📈 Total gagné : *${ADMIN_SPECIAL_BALANCE}* pièces`,
                    ``,
                    ...listLines,
                ],
                { admin: true, footer: 'Portefeuille Admin — Don interactif activé 🎁' }
            );

            // Image miku6 (lunettes studieuse) pour le portefeuille admin
            const imgAdmin = getImage('balance');
            if (imgAdmin) {
                await sock.sendMessage(chatId, {
                    image: imgAdmin,
                    caption
                }, { quoted: message });
            } else {
                await sock.sendMessage(chatId, { text: caption }, { quoted: message });
            }

            if (memberList.length > 0) {
                donState.set(normalizeJid(sender), { step: 'choose_member', memberList, chatId });
                saveRequest(normalizeJid(sender), chatId, { command: 'balance' });
            }

        } else {
            // ── PORTEFEUILLE MEMBRE ──────────────────────────────
            const caption = box(
                `${cur} ᴘᴏʀᴛᴇꜰᴇᴜɪʟʟᴇ`,
                [
                    `${BORDERS.star} Membre : *${name}*`,
                    ``,
                    `${BORDERS.sep3}`,
                    ``,
                    `${cur} Solde : *${user.balance || 0}* pièces`,
                    `📈 Total gagné : *${user.totalEarned || 0}* pièces`,
                    ``,
                    `${BORDERS.sep2}`,
                    ``,
                    `📅 *Activité du jour*`,
                    `${BORDERS.arrow} Messages : ${msgs}/${needed}`,
                    `${BORDERS.arrow} ${progressBar}`,
                    `${BORDERS.arrow} Récompense : ${rewarded ? '✅ Reçue !' : `⏳ encore ${Math.max(0, needed - msgs)} msg`}`,
                ],
                { footer: 'Miku Land ✿ Économie communautaire' }
            );

            // Image miku1 (close-up douce) pour le portefeuille membre
            const imgMember = getImage('balance');
            if (imgMember) {
                await sock.sendMessage(chatId, {
                    image: imgMember,
                    caption
                }, { quoted: message });
            } else {
                await sock.sendMessage(chatId, { text: caption }, { quoted: message });
            }
        }
    },

    // ── GESTION DES RÉPONSES INTERACTIVES (don) ──────────────────
    handleResponse: async (sock, message, body, pendingRequest) => {
        const chatId = message.key.remoteJid;
        const sender = message.key.participant || chatId;
        const adminId = normalizeJid(sender);
        const cur = config.economy.currency;

        const state = donState.get(adminId);
        if (!state) return;

        const trimmed = body.trim();

        if (state.step === 'choose_member') {
            const idx = parseInt(trimmed) - 1;
            if (isNaN(idx) || idx < 0 || idx >= state.memberList.length) {
                await sock.sendMessage(chatId, {
                    text:
                        `${BORDERS.top}\n` +
                        `${BORDERS.row}  ❌ Numéro invalide.\n` +
                        `${BORDERS.row}  Répondez avec *1* à *${state.memberList.length}*\n` +
                        `${BORDERS.bot}`
                }, { quoted: message });
                return;
            }

            const [targetId, targetData] = state.memberList[idx];
            const targetName = targetData.name || targetId;

            donState.set(adminId, { ...state, step: 'choose_amount', targetId, targetName });
            saveRequest(adminId, chatId, { command: 'balance' });

            const text = box(
                `🎁 ᴅᴏɴ ᴇɴ ᴄᴏᴜʀs`,
                [
                    `${BORDERS.flower} Destinataire : *${targetName}*`,
                    ``,
                    `${BORDERS.sep3}`,
                    ``,
                    `${BORDERS.note} Combien de pièces voulez-vous donner ?`,
                    `${BORDERS.arrow} Répondez avec le *montant* (ex : 50)`,
                    `${BORDERS.arrow} Ou tapez *annuler* pour arrêter`,
                ],
                { admin: true, footer: 'Miku Land ✿ Don en cours...' }
            );
            await sock.sendMessage(chatId, { text }, { quoted: message });
            return;
        }

        if (state.step === 'choose_amount') {
            if (trimmed.toLowerCase() === 'annuler') {
                donState.delete(adminId);
                deleteRequest(adminId, chatId);
                await sock.sendMessage(chatId, {
                    text: `${BORDERS.sep1}\n${BORDERS.flower} Don annulé.\n${BORDERS.sep1}`
                }, { quoted: message });
                return;
            }

            const amount = parseInt(trimmed);
            if (isNaN(amount) || amount <= 0) {
                await sock.sendMessage(chatId, {
                    text:
                        `${BORDERS.top}\n` +
                        `${BORDERS.row}  ❌ Montant invalide.\n` +
                        `${BORDERS.row}  Entrez un nombre positif (ex : 50)\n` +
                        `${BORDERS.bot}`
                }, { quoted: message });
                return;
            }

            const targetJid = state.targetId + '@s.whatsapp.net';
            const newBalance = giveCoins(targetJid, amount, state.targetName);

            donState.delete(adminId);
            deleteRequest(adminId, chatId);

            await sock.sendMessage(chatId, { react: { text: '🎁', key: message.key } });

            const caption = box(
                `🎁 ᴅᴏɴ ᴇꜰꜰᴇᴄᴛᴜÉ !`,
                [
                    `${BORDERS.flower} Destinataire : *${state.targetName}*`,
                    ``,
                    `${BORDERS.sep3}`,
                    ``,
                    `${cur} Pièces données : *+${amount}*`,
                    `💼 Nouveau solde : *${newBalance}* pièces`,
                    ``,
                    `${BORDERS.sep2}`,
                    `${BORDERS.spark} Don envoyé avec succès !`,
                ],
                { admin: true, footer: 'Miku Land ✿ Merci pour votre générosité ! 🌸' }
            );

            // Image miku7 (coeur kawaii) pour la confirmation de don
            const imgReward = getImage('reward');
            if (imgReward) {
                await sock.sendMessage(chatId, {
                    image: imgReward,
                    caption,
                    mentions: [targetJid]
                }, { quoted: message });
            } else {
                await sock.sendMessage(chatId, { text: caption, mentions: [targetJid] }, { quoted: message });
            }
        }
    }
};

function buildBar(current, max) {
    const filled = Math.min(current, max);
    const empty = max - filled;
    return '🟦'.repeat(filled) + '⬛'.repeat(empty);
}
