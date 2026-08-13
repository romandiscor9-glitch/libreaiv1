// =========================================================
// LibreAI - Configuration centralisée
// C'est le SEUL endroit où se trouvent les paramètres du site.
// La seule valeur que l'utilisateur doit fournir est OPENROUTER_API_KEY (dans .env)
// =========================================================
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// --- Secret de session : généré une fois et réutilisé ensuite (persiste entre redémarrages) ---
const SECRET_FILE = path.join(DATA_DIR, '.session_secret');
function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) {
    return process.env.SESSION_SECRET.trim();
  }
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const generated = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

const config = {
  PORT: parseInt(process.env.PORT, 10) || 3000,

  // --- Base de données locale (SQLite, aucune config externe requise) ---
  DB_PATH: path.join(DATA_DIR, 'libreai.sqlite'),
  DATA_DIR,

  // --- Sessions ---
  SESSION_SECRET: getSessionSecret(),
  SESSION_MAX_AGE_MS: 1000 * 60 * 60 * 24 * 7, // 7 jours

  // --- IA / OpenRouter ---
  OPENROUTER_API_KEY: (process.env.OPENROUTER_API_KEY || '').trim(),
  OPENROUTER_URL: 'https://openrouter.ai/api/v1/chat/completions',
  AI_MODEL: (process.env.AI_MODEL || 'openai/gpt-4o-mini').trim(),
  AI_TIMEOUT_MS: 45000,
  SITE_URL: process.env.SITE_URL || 'http://localhost:3000',

  // --- Admin ---
  // Code d'accès au panneau /admin. Vérifié UNIQUEMENT côté serveur.
  ADMIN_ACCESS_CODE: (process.env.ADMIN_ACCESS_CODE || '01?Bzall').trim(),

  // --- Sécurité / limites ---
  BCRYPT_ROUNDS: 12,
  MIN_PASSWORD_LENGTH: 8,
  RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000,
  RATE_LIMIT_MAX_AUTH: 30,
  RATE_LIMIT_MAX_CHAT: 60,
  RATE_LIMIT_MAX_ADMIN_LOGIN: 10,
};

module.exports = config;
