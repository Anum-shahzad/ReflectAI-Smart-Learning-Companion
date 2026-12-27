const jwt = require('jsonwebtoken');

const COOKIE = 'reflectai_session';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

// 'lax' works when frontend and API share a site. Use COOKIE_SAMESITE=none if they don't.
function cookieOptions() {
  const sameSite = process.env.COOKIE_SAMESITE || 'lax';
  return { httpOnly: true, sameSite, secure: sameSite === 'none' || process.env.NODE_ENV === 'production', path: '/' };
}

function startSession(res, user) {
  const token = jwt.sign({ id: user.id, v: user.token_version || 0 }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '7d' });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: MAX_AGE });
}

const endSession = (res) => res.clearCookie(COOKIE, cookieOptions());

module.exports = { COOKIE, startSession, endSession };
