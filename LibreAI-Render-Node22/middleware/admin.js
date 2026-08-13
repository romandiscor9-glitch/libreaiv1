/** Bloque l'accès aux routes admin si la session n'a pas été validée par le code côté serveur. */
function requireAdmin(req, res, next) {
  if (!req.session || req.session.isAdmin !== true) {
    return res.status(403).json({ error: "Accès administrateur refusé." });
  }
  next();
}

module.exports = { requireAdmin };
