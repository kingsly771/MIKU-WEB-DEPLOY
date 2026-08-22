// 🎵 MIKU BGM - Musique locale Miku Land
const path = require('path');
const fs = require('fs');

const AUDIO_DIR = path.join(__dirname, '../assets/audio');

const BGM_TRACKS = [
    {
        title: 'Eat Your Heart Out ft. Hatsune Miku',
        artist: 'Hatsune Miku',
        file: 'bgm1.mp3',
        mimetype: 'audio/mpeg',
        emoji: '🌸'
    },
    {
        title: 'Hatsune Hospitality',
        artist: 'Polybrow × Hatsune Miku',
        file: 'bgm2.m4a',
        mimetype: 'audio/mp4',
        emoji: '💙'
    },
    {
        title: 'Rabbit Hole',
        artist: 'DECO*27',
        file: 'bgm3.m4a',
        mimetype: 'audio/mp4',
        emoji: '✦'
    },
    {
        title: 'MAGICAL CURE LOVE SHOT feat. Hatsune Miku',
        artist: 'SAWTOWNE × Hatsune Miku',
        file: 'bgm4.m4a',
        mimetype: 'audio/mp4',
        emoji: '💎'
    },
];

let lastIndex = -1;

function getRandomBgm() {
    let idx;
    do {
        idx = Math.floor(Math.random() * BGM_TRACKS.length);
    } while (idx === lastIndex && BGM_TRACKS.length > 1);
    lastIndex = idx;
    return BGM_TRACKS[idx];
}

async function sendBgm(sock, chatId, message, BORDERS) {
    const track = getRandomBgm();
    const filepath = path.join(AUDIO_DIR, track.file);

    // Petit délai pour que le menu s'affiche d'abord
    await new Promise(r => setTimeout(r, 1200));

    try {
        // Vérifier que le fichier existe
        if (!fs.existsSync(filepath)) {
            console.error(`[BGM] Fichier introuvable : ${track.file}`);
            return;
        }

        const audioBuffer = fs.readFileSync(filepath);

        // Message d'annonce stylisé
        const announce =
            `${BORDERS.top}\n` +
            `${BORDERS.row}  🎵 *BGM — MIKU LAND*\n` +
            `${BORDERS.bot}\n\n` +
            `${BORDERS.note} *${track.title}*\n` +
            `${BORDERS.flower} ${track.artist}\n\n` +
            `${BORDERS.sep3}\n` +
            `> _Ambiance musicale Miku Land_ ${track.emoji}`;

        await sock.sendMessage(chatId, { text: announce });

        // Envoi audio local
        await sock.sendMessage(chatId, {
            audio: audioBuffer,
            mimetype: track.mimetype,
            ptt: false,
        });

    } catch (e) {
        console.error('[BGM] Erreur envoi audio:', e.message);
    }
}

module.exports = { sendBgm, getRandomBgm };
