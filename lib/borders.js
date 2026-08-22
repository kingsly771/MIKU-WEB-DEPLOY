// 🌸 BORDERS - Style visuel Miku Land
// Bordures kawaii inspirées de l'univers Hatsune Miku

const BORDERS = {

    // ── BORDURE PRINCIPALE (bleue/turquoise Miku) ──────────────────
    top:    `꒰ა ✦ ──────────────── ✦ ა꒱`,
    mid:    `✦━━━━━━━━━━━━━━━━━━✦`,
    bot:    `꒰ა ✦ ──────────────── ✦ ა꒱`,
    row:    `┊`,           // préfixe de ligne
    space:  `┊ `,

    // ── BORDURE ADMIN (royale/spéciale) ───────────────────────────
    adminTop: `『 👑 ════════════════ 👑 』`,
    adminBot: `『 👑 ════════════════ 👑 』`,
    adminRow: `║`,

    // ── SÉPARATEURS ───────────────────────────────────────────────
    sep1: `✿ · · · · · · · · · · · ✿`,
    sep2: `♪ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ♪`,
    sep3: `˚ · . · . · . · . · . · ˚`,

    // ── PUCES & DÉCORATIONS ───────────────────────────────────────
    bullet:  `✦`,
    arrow:   `➺`,
    star:    `✩`,
    flower:  `✿`,
    note:    `♪`,
    heart:   `♡`,
    diamond: `◈`,
    spark:   `⟡`,
};

/**
 * Construit un message stylisé Miku
 * @param {string} title  - Titre du bloc (ex: "💼 PORTEFEUILLE")
 * @param {string[]} lines - Lignes de contenu
 * @param {object} opts   - { admin: bool, footer: string, sep: bool }
 */
function box(title, lines, opts = {}) {
    const { admin = false, footer = '', sep = false } = opts;

    const T = admin ? BORDERS.adminTop : BORDERS.top;
    const B = admin ? BORDERS.adminBot : BORDERS.bot;
    const R = admin ? BORDERS.adminRow : BORDERS.row;

    let out = `${T}\n`;
    out += `${R}  ${title}\n`;
    if (sep) out += `${BORDERS.sep3}\n`;
    lines.forEach(l => {
        out += `${R}  ${l}\n`;
    });
    out += `${B}`;
    if (footer) out += `\n> _${footer}_`;
    return out;
}

module.exports = { BORDERS, box };
