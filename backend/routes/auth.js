const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const { authLimit } = require('../middleware/limits');
const { startSession, endSession } = require('../config/session');
const service = require('../services/auth');

router.post('/register', authLimit, validate({ body: s.register }), handle(async (req, res) => {
  const user = await service.register(req.valid.body);
  startSession(res, user);
  res.status(201).json({ user: service.publicUser(user) });
}));

router.post('/login', authLimit, validate({ body: s.login }), handle(async (req, res) => {
  const user = await service.login(req.valid.body);
  startSession(res, user);
  res.json({ user: service.publicUser(user) });
}));

// Also ends this user's sessions on other devices
router.post('/logout', auth, handle(async (req, res) => {
  await service.logout(req.user.id);
  endSession(res);
  res.json({ message: 'Signed out' });
}));

router.get('/me', auth, (req, res) => res.json({ user: service.publicUser(req.user) }));

router.patch('/me', auth, validate({ body: s.profile }), handle(async (req, res) => {
  res.json({ user: await service.rename(req.user, req.valid.body.name) });
}));

module.exports = router;
