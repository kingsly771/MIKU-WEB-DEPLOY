// 💰 ECONOMY - Système de pièces Miku Land
const fs = require('fs-extra');
const config = require('../config');

const DB_PATH = config.database.economy;

// ── INIT ────────────────────────────────────────────────
function initEconomy() {
    if (!fs.existsSync(DB_PATH)) {
        fs.outputJsonSync(DB_PATH, {}, { spaces: 2 });
    }
}

// ── LIRE ────────────────────────────────────────────────
function getAll() {
    initEconomy();
    return fs.readJsonSync(DB_PATH);
}

// ── PROFIL UTILISATEUR (avec valeurs par défaut) ────────
function getUser(jid) {
    const db = getAll();
    const id = normalizeId(jid);
    return db[id] || {
        balance: 0,
        dailyMessages: 0,
        dailyRewarded: false,
        lastReset: '',
        totalEarned: 0,
        name: ''
    };
}

// ── SAUVEGARDER UN UTILISATEUR ──────────────────────────
function saveUser(jid, data) {
    initEconomy();
    const db = getAll();
    const id = normalizeId(jid);
    db[id] = data;
    fs.writeJsonSync(DB_PATH, db, { spaces: 2 });
}

// ── DONNER DES PIÈCES ───────────────────────────────────
function giveCoins(jid, amount, name = '') {
    const user = getUser(jid);
    user.balance = (user.balance || 0) + amount;
    user.totalEarned = (user.totalEarned || 0) + amount;
    if (name) user.name = name;
    saveUser(jid, user);
    return user.balance;
}

// ── RETIRER DES PIÈCES ──────────────────────────────────
function removeCoins(jid, amount) {
    const user = getUser(jid);
    user.balance = Math.max(0, (user.balance || 0) - amount);
    saveUser(jid, user);
    return user.balance;
}

// ── ENREGISTRER UN MESSAGE (pour daily) ─────────────────
function trackMessage(jid, name = '') {
    const user = getUser(jid);
    const today = new Date().toISOString().split('T')[0];

    // Réinitialisation journalière
    if (user.lastReset !== today) {
        user.dailyMessages = 0;
        user.dailyRewarded = false;
        user.lastReset = today;
    }

    user.dailyMessages = (user.dailyMessages || 0) + 1;
    if (name) user.name = name;

    let rewarded = false;
    const threshold = config.economy.dailyMessages;
    const reward = config.economy.dailyReward;

    // Récompense si seuil atteint et pas encore récompensé aujourd'hui
    if (user.dailyMessages >= threshold && !user.dailyRewarded) {
        user.balance = (user.balance || 0) + reward;
        user.totalEarned = (user.totalEarned || 0) + reward;
        user.dailyRewarded = true;
        rewarded = true;
    }

    saveUser(jid, user);
    return { user, rewarded, reward };
}

// ── CLASSEMENT ──────────────────────────────────────────
function getLeaderboard(limit = 10) {
    const db = getAll();
    return Object.entries(db)
        .map(([id, data]) => ({ id, ...data }))
        .sort((a, b) => (b.balance || 0) - (a.balance || 0))
        .slice(0, limit);
}

// ── NORMALISER L'ID ─────────────────────────────────────
function normalizeId(jid) {
    return jid.split(':')[0].split('@')[0];
}

module.exports = { getUser, saveUser, giveCoins, removeCoins, trackMessage, getLeaderboard, getAll, normalizeId };
