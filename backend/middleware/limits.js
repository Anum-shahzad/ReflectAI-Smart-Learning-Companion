const rateLimit = require('express-rate-limit');

const make = (windowMs, limit, error) =>
  rateLimit({ skip: () => process.env.NODE_ENV === 'test', windowMs, limit, message: { error }, standardHeaders: true, legacyHeaders: false });

module.exports = {
  authLimit: make(15 * 60 * 1000, 20, 'Too many attempts. Try again in 15 minutes.'),
  aiLimit:   make(60 * 1000, 10, 'Too many AI requests. Wait a minute.'),
};
