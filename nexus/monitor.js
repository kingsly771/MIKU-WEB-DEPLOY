// 🛡️ NEXUS - MONITOR (Miku Land Edition)
const { getGroupSettings } = require('../lib/database');
const { isAdmin, normalizeJid } = require('../lib/authHelper');
const { t } = require('../lib/language');
const { BORDERS } = require('../lib/borders');
const { getUser, getAll } = require('../lib/economy');
const { getImage } = require('../lib/mikuImages');

const LINK_REGEX = /(https?:\/\/)?(chat\.whatsapp\.com\/[0-9A-Za-z]{20,24}|wa\.me\/\d+)/i;
const REACT_EMOJIS = ['🌸', '💙', '✦', '🎵', '💎', '✨', '🌟', '💫', '🎶', '🩵'];

// ── TITRE DE RANG ────────────────────────────────────────────────
function getRankTitle(totalEarned) {
    if (totalEarned >= 500) return '👑 Légende';
    if (totalEarned >= 200) return '💎 Diamant';
    if (totalEarned >= 100) return '🥇 Or';
    if (totalEarned >= 50)  return '🥈 Argent';
    if (totalEarned >= 20)  return '🥉 Bronze';
    return '🌱 Débutant';
}

// ── NUMÉRO DU MEMBRE DANS LE GROUPE ─────────────────────────────
function getMemberNumber(participants, jid) {
    const norm = jid.split('@')[0];
    const idx = participants.findIndex(p => p.id && p.id.split('@')[0] === norm);
    return idx >= 0 ? idx + 1 : '?';
}

// ── RANG DANS L'ÉCONOMIE ─────────────────────────────────────────
function getEconomyRank(jid) {
    const all = getAll();
    const sorted = Object.entries(all).sort((a, b) => (b[1].balance || 0) - (a[1].balance || 0));
    const norm = jid.split('@')[0];
    const pos = sorted.findIndex(([id]) => id === norm);
    return pos >= 0 ? pos + 1 : sorted.length + 1;
}

// --- 1. SURVEILLANCE DES MESSAGES ---
async function monitorMessage(sock, m) {
    try {
        const message = m.messages[0];
        if (!message) return;

        const chatId = message.key.remoteJid;
        if (!chatId.endsWith('@g.us')) return;

        const sender = message.key.participant || message.participant;
        if (message.key.fromMe) return;

        const body = message.message?.conversation || message.message?.extendedTextMessage?.text || message.message?.imageMessage?.caption || "";
        
        const settings = getGroupSettings(chatId);
        const userIsAdmin = await isAdmin(sock, chatId, sender);
        
        // --- AUTOREACT ---
        if (settings.autoreact && !message.key.fromMe) {
            const randomEmoji = REACT_EMOJIS[Math.floor(Math.random() * REACT_EMOJIS.length)];
            await sock.sendMessage(chatId, { react: { text: randomEmoji, key: message.key } });
        }

        if (userIsAdmin) return;

        // --- A. ANTILINK ---
        if (settings.antilink && LINK_REGEX.test(body)) {
            await sock.sendMessage(chatId, { delete: message.key });
            if (settings.antilinkAction === 'kick') {
                await sock.groupParticipantsUpdate(chatId, [sender], 'remove');
                await sock.sendMessage(chatId, { text: t('group.link_kick', { user: sender.split('@')[0] }) }, { mentions: [sender] });
            } else {
                await sock.sendMessage(chatId, { text: t('group.link_detected') });
            }
            return;
        }

        // --- B. ANTI-BADWORD ---
        if (settings.antibadword && settings.badwords.length > 0) {
            const isBad = settings.badwords.some(word => body.toLowerCase().includes(word.toLowerCase()));
            if (isBad) {
                await sock.sendMessage(chatId, { delete: message.key });
                await sock.sendMessage(chatId, { text: t('group.badword_detected') });
                return;
            }
        }

        // --- C. ANTI-TAG ---
        const mentions = message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        if (settings.antitag && mentions.length > 5) {
            await sock.sendMessage(chatId, { delete: message.key });
            await sock.groupParticipantsUpdate(chatId, [sender], 'remove');
            await sock.sendMessage(chatId, { text: t('group.tag_detected') });
            return;
        }

        // --- D. ANTI-MEDIA ---
        if (settings.antimedia && message.message) {
            const msgType = Object.keys(message.message)[0];
            const mediaTypes = ['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage', 'documentMessage'];
            if (mediaTypes.includes(msgType)) {
                await sock.sendMessage(chatId, { delete: message.key });
                return;
            }
        }

        // --- E. ANTI-TRANSFERT ---
        const contextInfo = message.message?.extendedTextMessage?.contextInfo || message.message?.imageMessage?.contextInfo || message.message?.videoMessage?.contextInfo;
        if (settings.antitransfert && contextInfo?.isForwarded) {
            await sock.sendMessage(chatId, { delete: message.key });
            await sock.sendMessage(chatId, { text: t('group.transfer_detected') });
            return;
        }

        // --- F. ANTI-SPAM ---
        if (settings.antispam && body.length > 3000) {
            await sock.sendMessage(chatId, { delete: message.key });
            await sock.groupParticipantsUpdate(chatId, [sender], 'remove');
            return;
        }

    } catch (e) {
        console.error("Erreur Monitor Message:", e);
    }
}

// --- 2. SURVEILLANCE DES ÉVÉNEMENTS GROUPE ---
async function monitorGroupUpdate(sock, update) {
    try {
        const { id, participants, action } = update;
        const settings = getGroupSettings(id);

        // --- G. ANTI-PROMOTE ---
        if (settings.antipromote && action === 'promote') {
            const author = update.author || update.actor;
            if (!author) return;
            const botId = normalizeJid(sock.user.id);
            if (normalizeJid(author) === botId) return;
            const config = require('../config');
            if (config.ownerNumber.some(n => author.includes(n))) return;
            for (const participant of participants) {
                await sock.groupParticipantsUpdate(id, [participant], 'demote');
            }
            await sock.groupParticipantsUpdate(id, [author], 'demote');
            await sock.sendMessage(id, { text: t('group.promote_detected') });
        }

        // --- H. ANTI-DEMOTE ---
        if (settings.antidemote && action === 'demote') {
            const author = update.author || update.actor;
            if (!author) return;
            const botId = normalizeJid(sock.user.id);
            if (normalizeJid(author) === botId) return;
            const config = require('../config');
            if (config.ownerNumber.some(n => author.includes(n))) return;
            for (const participant of participants) {
                await sock.groupParticipantsUpdate(id, [participant], 'promote');
            }
            await sock.groupParticipantsUpdate(id, [author], 'demote');
            await sock.sendMessage(id, { text: t('group.demote_detected') });
        }

        // --- I. WELCOME MIKU STYLE ---
        if (settings.welcome && action === 'add') {
            for (const participant of participants) {
                try {
                    await sendMikuWelcome(sock, id, participant);
                } catch (e) {
                    console.error('[WELCOME] Erreur:', e.message);
                }
            }
        }

        // --- J. GOODBYE MIKU STYLE ---
        if (settings.welcome && (action === 'remove' || action === 'leave')) {
            for (const participant of participants) {
                try {
                    await sendMikuGoodbye(sock, id, participant);
                } catch (e) {
                    console.error('[GOODBYE] Erreur:', e.message);
                }
            }
        }

    } catch (e) {
        console.error("Erreur Monitor Group:", e);
    }
}

// ── MESSAGE DE BIENVENUE MIKU ────────────────────────────────────
async function sendMikuWelcome(sock, groupId, participant) {
    // Récupérer les métadonnées du groupe
    const metadata = await sock.groupMetadata(groupId);
    const totalMembers = metadata.participants.length;
    const memberNum = getMemberNumber(metadata.participants, participant);
    const admins = metadata.participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin');
    const adminCount = admins.length;
    const groupName = metadata.subject || 'Miku Land';
    const groupDesc = metadata.desc || '✦ Bienvenue dans notre communauté Miku Land !';

    // Photo de profil du nouveau membre
    const ppUrl = await sock.profilePictureUrl(participant, 'image')
        .catch(() => null);

    // Données économiques du membre
    const userData = getUser(participant);
    const balance = userData.balance || 0;
    const totalEarned = userData.totalEarned || 0;
    const rankTitle = getRankTitle(totalEarned);
    const econRank = getEconomyRank(participant);
    const config = require('../config');
    const cur = config.economy.currency;

    // Numéro WhatsApp du membre
    const memberNumber = participant.split('@')[0];

    // ── CONSTRUCTION DU MESSAGE ──────────────────────────────────
    const caption =
        `${BORDERS.top}\n` +
        `${BORDERS.row}  🌸 *BIENVENUE SUR MIKU LAND !* 🌸\n` +
        `${BORDERS.bot}\n\n` +

        `${BORDERS.sep1}\n\n` +

        `${BORDERS.flower} *@${memberNumber}*\n` +
        `${BORDERS.note}  Tu es le membre *#${memberNum}* du groupe !\n\n` +

        `${BORDERS.sep3}\n\n` +

        `꒰ა 👤 *PROFIL* ა꒱\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Numéro : *+${memberNumber}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Titre : *${rankTitle}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} ${cur} Pièces : *${balance}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Rang éco : *#${econRank}*\n\n` +

        `꒰ა 👥 *GROUPE* ა꒱\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Nom : *${groupName}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Membres : *${totalMembers}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Admins : *${adminCount}*\n\n` +

        `${BORDERS.sep3}\n\n` +

        `꒰ა 📋 *DESCRIPTION* ა꒱\n` +
        `${BORDERS.row}  ${groupDesc}\n\n` +

        `${BORDERS.sep1}\n\n` +

        `${BORDERS.spark} Tape *${config.prefix}miku* pour voir le menu !\n` +
        `${BORDERS.note} Sois actif pour gagner des ${cur} pièces !\n\n` +
        `> _Miku Land ${BORDERS.flower} Communauté active & récompensée_ 🌸`;

    // ── ENVOI AVEC IMAGE MIKU ────────────────────────────────────
    // Si la pp est disponible, on l'utilise — sinon image Miku locale
    if (ppUrl) {
        await sock.sendMessage(groupId, {
            image: { url: ppUrl },
            caption,
            mentions: [participant]
        });
    } else {
        const mikuImg = getImage('menu');
        if (mikuImg) {
            await sock.sendMessage(groupId, {
                image: mikuImg,
                caption,
                mentions: [participant]
            });
        } else {
            await sock.sendMessage(groupId, {
                text: caption,
                mentions: [participant]
            });
        }
    }
}

// ── MESSAGE D'AU REVOIR MIKU ─────────────────────────────────────
async function sendMikuGoodbye(sock, groupId, participant) {
    const metadata = await sock.groupMetadata(groupId);
    const totalMembers = metadata.participants.length;
    const admins = metadata.participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin');
    const adminCount = admins.length;
    const groupName = metadata.subject || 'Miku Land';

    // Photo de profil du membre partant
    const ppUrl = await sock.profilePictureUrl(participant, 'image').catch(() => null);

    // Données économiques
    const userData = getUser(participant);
    const balance = userData.balance || 0;
    const totalEarned = userData.totalEarned || 0;
    const rankTitle = getRankTitle(totalEarned);
    const config = require('../config');
    const cur = config.economy.currency;
    const memberNumber = participant.split('@')[0];

    const caption =
        `${BORDERS.top}\n` +
        `${BORDERS.row}  💔 *AU REVOIR — MIKU LAND* 💔\n` +
        `${BORDERS.bot}\n\n` +

        `${BORDERS.sep1}\n\n` +

        `${BORDERS.flower} *@${memberNumber}* a quitté le groupe...\n\n` +

        `${BORDERS.sep3}\n\n` +

        `꒰ა 👤 *PROFIL* ა꒱\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Numéro : *+${memberNumber}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Titre obtenu : *${rankTitle}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} ${cur} Pièces gagnées : *${totalEarned}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Solde restant : *${balance}*\n\n` +

        `꒰ა 👥 *GROUPE* ა꒱\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Nom : *${groupName}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Membres restants : *${totalMembers}*\n` +
        `${BORDERS.row}  ${BORDERS.arrow} Admins : *${adminCount}*\n\n` +

        `${BORDERS.sep1}\n\n` +

        `${BORDERS.note} On espère te revoir bientôt ! 🌸\n` +
        `${BORDERS.spark} Merci d'avoir fait partie de Miku Land !\n\n` +
        `> _Miku Land ${BORDERS.flower} Tu nous manqueras_ 💙`;

    if (ppUrl) {
        await sock.sendMessage(groupId, {
            image: { url: ppUrl },
            caption,
            mentions: [participant]
        });
    } else {
        const mikuImg = getImage('menu');
        if (mikuImg) {
            await sock.sendMessage(groupId, {
                image: mikuImg,
                caption,
                mentions: [participant]
            });
        } else {
            await sock.sendMessage(groupId, {
                text: caption,
                mentions: [participant]
            });
        }
    }
}

module.exports = { monitorMessage, monitorGroupUpdate };
