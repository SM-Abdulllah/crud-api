const { supabase } = require("../lib/supabaseClient");

function extractBearerToken(req) {
  const authHeader = req.get("Authorization");

  if (!authHeader) {
    return null;
  }

  const parts = authHeader.trim().split(/\s+/);

  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return null;
  }

  return parts[1];
}

async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);

    if (!token) {
      return res.status(401).json({ error: "Access token required" });
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    req.accessToken = token;
    req.user = data.user;

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  extractBearerToken,
  requireAuth,
};
