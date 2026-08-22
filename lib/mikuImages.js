// 🖼️ MIKU IMAGES - Gestion des images locales Miku Land
const path = require('path');
const fs = require('fs');

const IMAGES_DIR = path.join(__dirname, '../assets/images');

// ── CATALOGUE DES IMAGES ─────────────────────────────────────────
const IMAGES = {
    // Images pour le menu (rotation aléatoire)
    menu: [
        'miku1.jpeg',  // Close-up micro, douce et kawaii
        'miku2.jpeg',  // Cyberpunk bleue, dynamique
        'miku3.jpeg',  // Hoodie grise, détendue
        'miku5.jpeg',  // Colorée et joyeuse avec notes
    ],
    // Image de démarrage/connexion (glitch dark, impactante)
    startup: [
        'miku4.jpeg',  // Glitch dark blue - parfaite pour la connexion
        'miku2.jpeg',  // Cyberpunk - alternative
    ],
    // Image portefeuille / balance (studieuse avec lunettes)
    balance: [
        'miku6.jpeg',  // Lunettes - studieuse / économie
    ],
    // Image récompense / give / don (coeur kawaii)
    reward: [
        'miku7.jpeg',  // Coeur kawaii - parfaite pour les récompenses
        'miku5.jpeg',  // Joyeuse - alternative
    ],
    // Toutes les images
    all: [
        'miku1.jpeg', 'miku2.jpeg', 'miku3.jpeg', 'miku4.jpeg',
        'miku5.jpeg', 'miku6.jpeg', 'miku7.jpeg',
    ],
};

let lastMenuIdx = -1;

/**
 * Retourne un buffer image depuis le catalogue
 * @param {'menu'|'startup'|'balance'|'reward'|'all'} category
 * @param {boolean} random - choisir aléatoirement (défaut: true)
 */
function getImage(category = 'menu', random = true) {
    const list = IMAGES[category] || IMAGES.menu;
    let idx;
    if (random) {
        do {
            idx = Math.floor(Math.random() * list.length);
        } while (idx === lastMenuIdx && list.length > 1);
        lastMenuIdx = idx;
    } else {
        idx = 0;
    }
    const filename = list[idx];
    const filepath = path.join(IMAGES_DIR, filename);
    try {
        return fs.readFileSync(filepath);
    } catch (e) {
        console.error(`[IMAGE] Impossible de lire ${filename}:`, e.message);
        return null;
    }
}

/**
 * Retourne le chemin absolu d'une image
 */
function getImagePath(category = 'menu', idx = 0) {
    const list = IMAGES[category] || IMAGES.menu;
    return path.join(IMAGES_DIR, list[idx % list.length]);
}

module.exports = { getImage, getImagePath, IMAGES };
