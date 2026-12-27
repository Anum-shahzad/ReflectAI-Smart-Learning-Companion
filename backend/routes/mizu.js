const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const { aiLimit } = require('../middleware/limits');
const service = require('../services/mizu');

router.use(auth);
// Mizu is decoration: if it fails, stay quiet instead of showing an error
router.post('/react', aiLimit, validate({ body: s.mizu }), handle(async (req, res) => {
  const { trigger, data } = req.valid.body;
  const line = await service.react(trigger, data).catch(() => null);
  res.json({ line });
}));

module.exports = router;
