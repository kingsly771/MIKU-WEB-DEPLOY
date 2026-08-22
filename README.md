# 🌸 MIKU — Bot officiel de Miku Land

> Bot WhatsApp communautaire avec système d'économie, quiz surprises et récompenses d'activité.

---

## ✨ Fonctionnalités principales

### 💰 Système de pièces
- Chaque membre possède un **portefeuille personnel**
- Les pièces sont distribuées par l'admin ou gagnées via l'activité
- Commande `.balance` pour consulter son solde

### 🎁 Distribution admin
| Commande | Description |
|----------|-------------|
| `.give @membre 50` | Donne 50 pièces à un membre |

> Réservé au propriétaire et aux utilisateurs Sudo

### 📅 Récompense d'activité (Daily automatique)
- Envoyer **5 messages** dans un groupe en une journée = **+5 pièces**
- Le compteur se remet à zéro chaque jour à minuit
- Notification automatique dans le groupe lors de la récompense

### 🧠 Quiz surprises automatiques
- Le bot lance des quiz toutes les ~4 heures dans les groupes actifs
- Le premier à répondre correctement gagne **+10 pièces**
- Un indice est donné à mi-temps
- L'admin peut aussi déclencher un quiz manuellement avec `.quiz`

### 🏆 Classement
- `.top` affiche les membres avec le plus de pièces
- `.rank` affiche votre profil, rang et titre

---

## 📋 Liste des commandes

### 💰 Économie
| Commande | Description |
|----------|-------------|
| `.balance` | Voir votre solde et activité du jour |
| `.rank` | Voir votre profil complet et rang |
| `.top` | Classement des membres les plus riches |
| `.give @user <montant>` | Donner des pièces (Admin) |
| `.quiz` | Lancer un quiz manuellement (Admin) |

### 🎮 Général
| Commande | Description |
|----------|-------------|
| `.menu` | Affiche le menu complet |
| `.ping` | Tester la latence |

### 👥 Groupe (Admin)
| Commande | Description |
|----------|-------------|
| `.kick @user` | Retirer un membre |
| `.promote @user` | Promouvoir admin |
| `.tagall` | Taguer tous les membres |
| `.antilink on/off` | Activer l'anti-lien |
| `.welcome on/off` | Activer le message de bienvenue |

### 🔐 Propriétaire
| Commande | Description |
|----------|-------------|
| `.mode public/private` | Changer le mode |
| `.prefix .` | Changer le préfixe |
| `.sudo @user` | Ajouter un sudo |

---

## 🚀 Installation

```bash
# 1. Cloner / déposer le projet
cd miku-land

# 2. Installer les dépendances
npm install

# 3. Configurer
cp .env.example .env
# Éditez .env avec votre numéro WhatsApp

# 4. Démarrer
npm start
```

---

## 🎖️ Titres selon les pièces gagnées

| Titre | Pièces totales gagnées |
|-------|----------------------|
| 🌱 Débutant | 0 — 19 |
| 🥉 Bronze | 20 — 49 |
| 🥈 Argent | 50 — 99 |
| 🥇 Or | 100 — 199 |
| 💎 Diamant | 200 — 499 |
| 👑 Légende de Miku Land | 500+ |

---

## ⚙️ Configuration de l'économie (`config.js`)

```js
economy: {
  currency: '🪙',
  dailyMessages: 5,    // Messages requis pour le daily
  dailyReward: 5,      // Pièces reçues
  quizInterval: 4,     // Heures entre les quiz
  quizReward: 10,      // Pièces par bonne réponse
  quizTimeout: 30,     // Secondes pour répondre
}
```

---

*Miku Land — Communauté active & récompensée* 🌸
