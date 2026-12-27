const jwt = require('jsonwebtoken');
const users = require('../repositories/users');
const { COOKIE, endSession } = require('../config/session');

module.exports = async function authMiddleware(req, res, next) {
  const reject = () => { endSession(res); res.status(401).json({ error: 'Please sign in again' }); };

  let decoded;
  try {
    decoded = jwt.verify(req.cookies?.[COOKIE] || '', process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return reject();
  }

  try {
    const user = await users.findById(decoded.id);
    if (!user || user.token_version !== decoded.v) return reject();
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
