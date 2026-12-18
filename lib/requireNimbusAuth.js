// Verifies tokens against a running Nimbus instance's /api/auth/verify endpoint.
// This is the ONLY piece of "auth" code in this entire application — there's no
// password handling, no JWT signing, no user database here at all. Every one of
// those responsibilities belongs to Nimbus; this app just asks Nimbus "is this
// token good, and whose is it?" on each protected request.

// Small in-memory cache so we're not calling Nimbus on literally every request.
// Swap for Redis/etc. if this app ever runs as more than one instance.
const cache = new Map();

function requireNimbusAuth({ nimbusUrl, cacheTtlMs = 30000 }) {
  if (!nimbusUrl) {
    throw new Error('requireNimbusAuth: nimbusUrl is required');
  }

  return async function (req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: 'Missing Authorization header' });
    }

    const cached = cache.get(token);
    if (cached && cached.expiresAt > Date.now()) {
      req.nimbusUser = cached.user;
      return next();
    }

    try {
      const response = await fetch(`${nimbusUrl}/api/auth/verify`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        return res.status(401).json({ error: 'Invalid or expired token' });
      }

      const data = await response.json();
      cache.set(token, { user: data.user, expiresAt: Date.now() + cacheTtlMs });
      req.nimbusUser = data.user;
      next();
    } catch (err) {
      res.status(502).json({ error: 'Could not reach the login service', details: err.message });
    }
  };
}

module.exports = requireNimbusAuth;
