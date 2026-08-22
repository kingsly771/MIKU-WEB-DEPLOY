// ⚙️ MIKU - CONFIGURATION (Via .env)
require('dotenv').config();

module.exports = {
  // --- IDENTITÉ ---
  botName: process.env.BOT_NAME || 'ᴍɪᴋᴜ',
  ownerName: process.env.OWNER_NAME || 'Admin',
  ownerNumber: (process.env.OWNER_NUMBER || '237650471093').split(','),
  phoneNumber: process.env.OWNER_NUMBER || '237650471093',
  prefix: process.env.PREFIX || '.',
  communityName: 'Miku Land',

  // --- PARAMÈTRES INTERNES ---
  sessionName: process.env.SESSION_NAME || 'session',
  defaultLang: process.env.DEFAULT_LANG || 'fr',
  autoRead: process.env.AUTO_READ === 'true',
  
  // --- NEWSLETTER & LINKS ---
  logoUrl: process.env.LOGO_URL || 'https://i.postimg.cc/8cKZBMZw/lv-0-20251105211949.jpg',

  // --- OPTIMISATIONS ---
  syncFullHistory: false, 
  keepAliveInterval: 30000, 

  // --- ÉCONOMIE ---
  economy: {
    currency: '🪙',
    currencyName: 'pièces',
    dailyMessages: 5,      // Nombre de messages pour gagner les pièces quotidiennes
    dailyReward: 5,        // Pièces reçues après X messages dans la journée
    quizInterval: 4,       // Heures entre chaque quiz automatique (ex: 4h)
    quizReward: 10,        // Pièces par bonne réponse au quiz
    quizTimeout: 30,       // Secondes pour répondre au quiz
  },

  // --- BASE DE DONNÉES (JSON) ---
  database: {
    users: './database/users.json',
    groups: './database/groups.json',
    settings: './database/settings.json',
    economy: './database/economy.json',  // NOUVEAU
  }
};
