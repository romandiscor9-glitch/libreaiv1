const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db/database');
const config = require('../config/config');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_AUTH,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez plus tard.' },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(u) {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    createdAt: u.created_at,
    lastLogin: u.last_login,
  };
}

router.post('/register', authLimiter, (req, res) => {
  try {
    let { email, username, password, confirmPassword } = req.body || {};
    email = (email || '').trim().toLowerCase();
    username = (username || '').trim();
    password = password || '';
    confirmPassword = confirmPassword || '';

    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Adresse e-mail invalide." });
    }
    if (!username || username.length < 2 || username.length > 40) {
      return res.status(400).json({ error: "Le nom d'utilisateur doit contenir entre 2 et 40 caractères." });
    }
    if (password.length < config.MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ error: `Le mot de passe doit contenir au moins ${config.MIN_PASSWORD_LENGTH} caractères.` });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'La confirmation du mot de passe ne correspond pas.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail.' });
    }

    const hash = bcrypt.hashSync(password, config.BCRYPT_ROUNDS);
    const info = db
      .prepare('INSERT INTO users (email, username, password_hash, last_login) VALUES (?, ?, ?, datetime(\'now\'))')
      .run(email, username, hash);

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Erreur lors de la création de la session.' });
      req.session.userId = info.lastInsertRowid;
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
      res.status(201).json({ user: publicUser(user) });
    });
  } catch (err) {
    console.error('register error', err);
    res.status(500).json({ error: "Erreur serveur lors de l'inscription." });
  }
});

router.post('/login', authLimiter, (req, res) => {
  try {
    let { email, password } = req.body || {};
    email = (email || '').trim().toLowerCase();
    password = password || '';

    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail et mot de passe requis.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'E-mail ou mot de passe incorrect.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Ce compte a été désactivé. Contactez un administrateur.' });
    }

    db.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?").run(user.id);

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Erreur lors de la création de la session.' });
      req.session.userId = user.id;
      res.json({ user: publicUser(user) });
    });
  } catch (err) {
    console.error('login error', err);
    res.status(500).json({ error: 'Erreur serveur lors de la connexion.' });
  }
});

router.post('/logout', (req, res) => {
  if (!req.session) return res.json({ ok: true });
  req.session.destroy(() => {
    res.clearCookie('libreai.sid');
    res.json({ ok: true });
  });
});

router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  res.json({ user: publicUser(user) });
});

module.exports = router;
