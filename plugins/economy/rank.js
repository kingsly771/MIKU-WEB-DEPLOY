// 📊 Plugin: RANK - Profil & rang (Style Miku Land)
const { getUser, getAll } = require('../../lib/economy');
const { BORDERS, box } = require('../../lib/borders');
const config = require('../../config');

module.exports = {
    name: 'rank',
    aliases: ['profil', 'stats'],
    category: 'economy',
    description: 'Voir votre rang et vos statistiques',
    usage: '.rank',
    groupOnly: false,
    ownerOnly: false,
    adminOnly: false,

    execute: async (sock, message, args, msgOptions) => {
        await sock.sendMessage(message.key.remoteJid, { react: { text: '🌸', key: message.key } });

        const sender = message.key.participant || message.key.remoteJid;
        const name = message.pushName || 'Membre';
        const user = getUser(sender);
        const cur = config.economy.currency;

        const all = getAll();
        const sorted = Object.values(all).sort((a, b) => (b.balance || 0) - (a.balance || 0));
        const rank = sorted.findIndex(u => (u.balance || 0) <= (user.balance || 0)) + 1;
        const total = sorted.length;

        const today = new Date().toISOString().split('T')[0];
        const isToday = user.lastReset === today;
        const msgs = isToday ? (user.dailyMessages || 0) : 0;
        const needed = config.economy.dailyMessages;
        const rewarded = isToday && user.dailyRewarded;

        const titre = getRankTitle(user.totalEarned || 0);

        const text = box(
            `📊 ᴘʀᴏꜰɪʟ ᴍɪᴋᴜ ʟᴀɴᴅ`,
            [
                `${BORDERS.flower} Pseudo : *${name}*`,
                `${BORDERS.diamond} Titre : *${titre}*`,
                `${BORDERS.star} Rang : *#${rank}* sur ${total} membres`,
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
                `${BORDERS.arrow} Daily : ${rewarded ? '✅ Réclamé' : '⏳ En cours'}`,
            ],
            { footer: 'Miku Land ✿ Soyez actif pour gagner des pièces !' }
        );

        await sock.sendMessage(message.key.remoteJid, { text }, { quoted: message });
    }
};

function getRankTitle(totalEarned) {
    if (totalEarned >= 500) return '👑 Légende de Miku Land';
    if (totalEarned >= 200) return '💎 Diamant';
    if (totalEarned >= 100) return '🥇 Or';
    if (totalEarned >= 50)  return '🥈 Argent';
    if (totalEarned >= 20)  return '🥉 Bronze';
    return '🌱 Débutant';
}
