const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const service = require('../services/analytics');

router.use(auth);
router.get('/', validate({ query: s.analyticsQuery }), handle(async (req, res) => {
  res.json(await service.summary(req.user.id, req.valid.query.tzOffset));
}));

module.exports = router;
