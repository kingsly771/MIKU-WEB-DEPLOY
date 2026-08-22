// 🏆 Plugin: LEADERBOARD - Classement (Style Miku Land)
const { getLeaderboard } = require('../../lib/economy');
const { BORDERS, box } = require('../../lib/borders');
const config = require('../../config');

module.exports = {
    name: 'top',
    aliases: ['leaderboard', 'classement', 'richlist'],
    category: 'economy',
    description: 'Classement des membres les plus riches',
    usage: '.top',
    groupOnly: false,
    ownerOnly: false,
    adminOnly: false,

    execute: async (sock, message, args, msgOptions) => {
        await sock.sendMessage(message.key.remoteJid, { react: { text: '🏆', key: message.key } });

        const top = getLeaderboard(10);
        const cur = config.economy.currency;

        if (top.length === 0) {
            const text = box(
                `🏆 ᴄʟᴀssᴇᴍᴇɴᴛ`,
                [
                    `${BORDERS.flower} Aucun membre pour l'instant.`,
                    `${BORDERS.note} Participez aux activités`,
                    `${BORDERS.note} pour gagner des ${cur} !`,
                ],
                { footer: 'Miku Land ✿ Économie communautaire' }
            );
            return sock.sendMessage(message.key.remoteJid, { text }, { quoted: message });
        }

        const medals = ['🥇', '🥈', '🥉', '❹', '❺', '❻', '❼', '❽', '❾', '❿'];

        const lines = [`${BORDERS.sep3}`, ``];
        top.forEach((user, i) => {
            const medal = medals[i] || `${i + 1}.`;
            const name = user.name || user.id || 'Membre';
            lines.push(`${medal}  *${name}*`);
            lines.push(`   ${cur} ${user.balance || 0} pièces`);
            lines.push(``);
        });
        lines.push(`${BORDERS.sep3}`);

        const text = box(
            `🏆 ᴄʟᴀssᴇᴍᴇɴᴛ ᴍɪᴋᴜ ʟᴀɴᴅ`,
            lines,
            { footer: 'Miku Land ✿ Les membres les plus actifs' }
        );

        await sock.sendMessage(message.key.remoteJid, { text }, { quoted: message });
    }
};
