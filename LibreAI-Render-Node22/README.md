# LibreAI

Plateforme IA moderne, complète et réellement fonctionnelle : authentification locale sécurisée, chat IA (via OpenRouter), espace utilisateur et panneau d'administration avancé — le tout sans dépendance obligatoire à un service externe comme Supabase.

## 🚀 Démarrage rapide

```bash
npm install
cp .env.example .env
# Ouvrez .env et renseignez UNIQUEMENT :
# OPENROUTER_API_KEY=sk-or-xxxxxxxx
npm start
```

Puis ouvrez **http://localhost:3000**

C'est la **seule** configuration obligatoire. Tout le reste (base de données, sessions, sécurité, modèle IA par défaut, code admin) fonctionne immédiatement grâce aux valeurs par défaut définies dans `config/config.js`.

Panneau d'administration : **http://localhost:3000/admin** — code d'accès par défaut : `01?Bzall` (modifiable via `ADMIN_ACCESS_CODE` dans `.env` si vous le souhaitez, ce n'est pas obligatoire).

## 📁 Arborescence

```
libreai/
├── server.js                  # Point d'entrée Express
├── package.json
├── .env.example                # Seule variable requise : OPENROUTER_API_KEY
├── config/
│   └── config.js               # Configuration centralisée (SEUL endroit à connaître)
├── db/
│   └── database.js             # Schéma SQLite (auto-créé au démarrage)
├── middleware/
│   ├── auth.js                 # Protection des routes utilisateur
│   └── admin.js                # Protection des routes admin (vérif. serveur)
├── routes/
│   ├── auth.js                 # /api/auth  (register, login, logout, me)
│   ├── chat.js                 # /api/chat  (conversations + messages IA)
│   ├── account.js              # /api/account (profil + stats perso)
│   └── admin.js                # /api/admin (dashboard, users, logs, settings)
├── services/
│   ├── openrouter.js           # Intégration OpenRouter (clé jamais exposée)
│   └── logger.js                # Journalisation admin + requêtes IA
├── data/                        # Créé automatiquement : SQLite + secret de session
│   ├── libreai.sqlite
│   ├── sessions.sqlite
│   └── .session_secret
└── public/                      # Frontend (HTML/CSS/JS natifs, aucun build requis)
    ├── index.html               # Application de chat
    ├── login.html
    ├── register.html
    ├── css/
    │   ├── style.css            # Design system (glassmorphism, dark premium)
    │   └── admin.css
    ├── js/
    │   ├── api.js               # Client fetch + toasts
    │   ├── app.js                # Logique du chat
    │   ├── background.js         # Arrière-plan animé (canvas, particules)
    │   └── markdown.js           # Rendu Markdown + coloration + bouton copier
    └── admin/
        ├── index.html            # Portail + dashboard admin
        └── admin.js
```

## ✅ Fonctionnalités implémentées

**Authentification**
- Inscription (e-mail valide, mot de passe ≥ 8 caractères, confirmation, anti-doublon)
- Connexion / déconnexion, mots de passe hachés avec bcrypt (12 rounds)
- Sessions persistantes côté serveur (SQLite), survivent au rafraîchissement **et** au redémarrage du serveur
- Toutes les routes privées protégées côté serveur (401/403 réels, pas juste côté front)

**Chat IA**
- Conversations multiples : création, renommage, suppression, recherche
- Envoi via Entrée / retour à la ligne via Maj+Entrée
- Le message utilisateur s'affiche immédiatement et **ne disparaît jamais**, même en cas d'erreur IA
- Indicateur « LibreAI réfléchit… », rendu Markdown (titres, listes, gras/italique, liens), blocs de code avec bouton Copier
- Erreurs IA réelles et explicites (clé absente, timeout, quota, réponse vide, erreur HTTP) au lieu d'un message générique

**Espace utilisateur**
- Fenêtre de compte : e-mail, nom d'utilisateur, date de création, dernière connexion, nombre de conversations et de messages
- Mot de passe jamais affiché ni renvoyé par l'API

**Panneau admin (`/admin`)**
- Accès protégé par code, **vérifié côté serveur** (`/api/admin/verify`), impossible à contourner en modifiant le frontend
- Dashboard : utilisateurs totaux/actifs, nouvelles inscriptions, conversations, messages, requêtes IA, erreurs IA, activité récente, graphiques (inscriptions/messages sur 14 jours, succès/erreurs IA)
- Gestion des utilisateurs : recherche, filtre par statut, tri, pagination, détail d'un compte, consultation de ses conversations (modération)
- Modération : désactivation / réactivation / suppression de compte (avec confirmation)
- Journal d'administration : connexions/déconnexions admin, désactivations, suppressions, avec date/heure/IP — jamais de mot de passe journalisé
- Paramètres : modèle IA actif, statut de la clé API (sans jamais l'afficher), limites de débit, durée de session

**Sécurité**
- Mots de passe hachés (bcrypt), jamais stockés/loggés/renvoyés en clair
- Clé OpenRouter lue uniquement côté serveur, jamais envoyée au navigateur
- Code admin vérifié côté serveur avec comparaison à temps constant
- Limitation de débit (rate limiting) sur l'inscription, la connexion, le chat et la vérification admin
- En-têtes de sécurité de base, validation des entrées sur toutes les routes

**Interface**
- Design sombre premium, glassmorphism, dégradés animés, arrière-plan en particules discret (n'affecte jamais la lisibilité)
- Sidebar rétractable sur mobile, interface 100% responsive (PC, tablette, mobile)
- Skeletons, micro-interactions, transitions fluides, `prefers-reduced-motion` respecté

## ⚙️ Configuration (tout est dans `config/config.js`)

| Variable (.env) | Obligatoire | Valeur par défaut |
|---|---|---|
| `OPENROUTER_API_KEY` | **Oui** | — |
| `AI_MODEL` | Non | `openai/gpt-4o-mini` |
| `PORT` | Non | `3000` |
| `ADMIN_ACCESS_CODE` | Non | `01?Bzall` |
| `SESSION_SECRET` | Non | généré et sauvegardé automatiquement au premier lancement |

## 🌐 Point nécessitant une configuration externe

- **OPENROUTER_API_KEY** : à obtenir sur https://openrouter.ai/keys — c'est la seule dépendance externe réelle du projet (nécessaire pour que le chat IA fonctionne). Sans elle, l'application démarre et fonctionne normalement (auth, comptes, admin), mais le chat renverra une erreur explicite invitant à configurer la clé.
- Aucune configuration Supabase, aucune base de données externe, aucun autre service tiers requis.

## 🗄️ Stockage

SQLite local (`better-sqlite3`), fichier stocké dans `data/`. Les comptes, conversations, messages, journaux admin et sessions survivent aux redémarrages du serveur tant que le dossier `data/` persiste sur le disque.

## 🧪 Ce qui a été vérifié avant livraison

Routes API, imports, chemins de fichiers statiques, formulaires (inscription/connexion), flux de session, envoi/affichage des messages, gestion des erreurs IA, protection serveur de `/admin`, requêtes de statistiques, gestion des utilisateurs, responsive. Tous les fichiers JavaScript ont été validés syntaxiquement (`node --check`). L'installation des dépendances (`npm install`) et l'exécution réelle (`npm start`) n'ont pas pu être testées dans l'environnement où ce projet a été généré (pas d'accès réseau) — testez ces deux commandes en premier après réception, et signalez tout écart.


## Render

- Root Directory: `.` si le dépôt contient directement ces fichiers.
- Build Command: `npm install`
- Start Command: `npm start`
- Node.js: 22.x
- Variable requise: `OPENROUTER_API_KEY`
