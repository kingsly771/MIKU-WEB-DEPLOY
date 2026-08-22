// 🚀 MIKU - HANDLER (Miku Land Edition)
const path = require('path');
const fs = require('fs');
const config = require('../config');
const chalk = require('chalk');
const { isAdmin, isOwner: checkIsOwner, isSudo, normalizeJid } = require('../lib/authHelper');
const { buildMessageOptions } = require('../lib/utils');
const { getSettings } = require('../lib/database');
const { getRequest, deleteRequest } = require('../lib/store');
const { t } = require('../lib/language');
const { trackMessage } = require('../lib/economy');
const { BORDERS } = require('../lib/borders');

// Chargement des plugins
const plugins = {};
const aliases = {};

function loadPlugins() {
    console.log(chalk.cyan('📥 Chargement des plugins...'));
    const pluginDir = path.join(__dirname, '../plugins');
    
    if (!fs.existsSync(pluginDir)) fs.mkdirSync(pluginDir);

    const categories = fs.readdirSync(pluginDir);
    categories.forEach(category => {
        const catPath = path.join(pluginDir, category);
        if (fs.lstatSync(catPath).isDirectory()) {
            fs.readdirSync(catPath).forEach(file => {
                if (file.endsWith('.js')) {
                    try {
                        const pluginModule = require(path.join(catPath, file));
                        const commands = Array.isArray(pluginModule) ? pluginModule : [pluginModule];
                        commands.forEach(plugin => {
                            if (plugin && plugin.name) {
                                plugins[plugin.name] = plugin;
                                if (plugin.aliases) {
                                    plugin.aliases.forEach(alias => aliases[alias] = plugin.name);
                                }
                            }
                        });
                    } catch (err) {
                        console.error(chalk.red(`Erreur chargement ${file}:`), err);
                    }
                }
            });
        }
    });
    console.log(chalk.cyan(`✅ ${Object.keys(plugins).length} plugins chargés.\n`));
}

// Handler de message
async function messageHandler(sock, m) {
    try {
        const message = m.messages[0];
        if (!message) return;

        if (message.key.fromMe && !message.message?.conversation && !message.message?.extendedTextMessage) return;

        const chatId = message.key.remoteJid;
        const isGroup = chatId.endsWith('@g.us');
        
        let sender;
        if (message.key.fromMe) {
            sender = sock.user.id.split(':')[0] + '@s.whatsapp.net';
        } else {
            sender = isGroup ? (message.key.participant || message.participant) : chatId;
        }

        const body = message.message?.conversation || message.message?.extendedTextMessage?.text || message.message?.imageMessage?.caption || "";

        // ── TRACKING DAILY (messages dans les groupes) ──
        if (isGroup && !message.key.fromMe && body) {
            const name = message.pushName || '';
            const result = trackMessage(sender, name);
            if (result.rewarded) {
                // Notification discrète dans le groupe
                setTimeout(async () => {
                    await sock.sendMessage(chatId, {
                        text:
                            `${BORDERS.top}\n` +
                            `${BORDERS.row}  🌸 *RÉCOMPENSE QUOTIDIENNE*\n` +
                            `${BORDERS.bot}\n\n` +
                            `${BORDERS.flower} *${name || 'Un membre'}* a envoyé ${config.economy.dailyMessages} messages aujourd'hui !\n\n` +
                            `${BORDERS.sep3}\n\n` +
                            `${config.economy.currency} Gain : *+${result.reward} pièces* reçues !\n\n` +
                            `> _Miku Land ${BORDERS.note} Continuez comme ça !_ 🌸`,
                        mentions: [sender]
                    });
                }, 1500);
            }
        }

        // ── REQUÊTES INTERACTIVES ──
        let senderNum;
        if (message.key.fromMe) {
            senderNum = normalizeJid(sock.user?.id || "");
        } else {
            senderNum = normalizeJid(sender);
        }
        
        const pendingRequest = getRequest(senderNum, chatId);
        if (pendingRequest) {
            const settings = getSettings();
            const prefix = settings.prefix || config.prefix;
            
            if (body.startsWith(prefix)) {
                deleteRequest(senderNum, chatId);
            } else {
                const plugin = plugins[pendingRequest.command];
                if (plugin && plugin.handleResponse) {
                    await plugin.handleResponse(sock, message, body, pendingRequest);
                    return;
                }
            }
        }

        // ── CHATBOT IA ──
        const settings = getSettings();
        const chatbotMode = settings.chatbotMode || 'off';

        if (chatbotMode !== 'off' && !message.key.fromMe) {
            const isPrivate = !isGroup;
            let shouldReply = false;

            if (chatbotMode === 'both') shouldReply = true;
            else if (chatbotMode === 'private' && isPrivate) shouldReply = true;
            else if (chatbotMode === 'group' && isGroup) shouldReply = true;

            if (shouldReply && isGroup) {
                const quotedParticipant = message.message?.extendedTextMessage?.contextInfo?.participant;
                const botId = normalizeJid(sock.user?.id || "") + "@s.whatsapp.net";
                if (quotedParticipant !== botId && !body.includes("@" + botId.split('@')[0])) {
                    shouldReply = false;
                }
            }

            const prefix = settings.prefix || config.prefix;
            if (shouldReply && body && !body.startsWith(prefix)) {
                const axios = require('axios');
                const API_KEY = 'gifted';
                // Prompt adapté à Miku Land
                const prompt = `Tu es MIKU, le bot officiel de la communauté WhatsApp "Miku Land". Tu es adorable, enthousiaste et tu adores animer la communauté. Tu parles toujours en français et tu termines souvent tes messages avec une petite note positive.`;
                
                await sock.sendPresenceUpdate('composing', chatId);
                
                try {
                    const { data } = await axios.get(`https://api.giftedtech.co.ke/api/ai/custom?apikey=${API_KEY}&q=${encodeURIComponent(body)}&prompt=${encodeURIComponent(prompt)}`);
                    if (data && data.success && data.result) {
                        await sock.sendMessage(chatId, { text: data.result }, { quoted: message });
                    }
                } catch (e) {
                    console.error("Erreur Chatbot Auto:", e.message);
                }
                
                await sock.sendPresenceUpdate('paused', chatId);
                return;
            }
        }

        // ── COMMANDES ──
        const prefix = settings.prefix || config.prefix;
        if (!body.startsWith(prefix)) return;

        const args = body.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();
        const pluginName = plugins[commandName] ? commandName : aliases[commandName];
        
        if (pluginName) {
            const plugin = plugins[pluginName];
            const senderNum = normalizeJid(sender);
            const isOwner = checkIsOwner(sock, message);
            const isUserSudo = isSudo(sender);

            if (settings.mode === 'private' && !isOwner && !isUserSudo) return;

            if (plugin.ownerOnly && !isOwner) return;

            if (plugin.groupOnly && !isGroup) {
                return sock.sendMessage(chatId, { text: t('system.group_only') }, { quoted: message });
            }

            if (plugin.adminOnly && isGroup) {
                const userIsAdmin = await isAdmin(sock, chatId, sender);
                if (!userIsAdmin && !isOwner) {
                    return sock.sendMessage(chatId, { text: t('system.admin_only') }, { quoted: message });
                }
            }

            const msgOptions = buildMessageOptions(plugin, settings);
            console.log(chalk.yellow(`[EXEC] ${pluginName} par ${senderNum}`));
            await plugin.execute(sock, message, args, msgOptions);
        }

    } catch (e) {
        console.error(chalk.red("Erreur Handler:"), e);
    }
}

module.exports = { loadPlugins, messageHandler };
