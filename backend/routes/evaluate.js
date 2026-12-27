const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const { aiLimit } = require('../middleware/limits');
const service = require('../services/evaluation');

router.use(auth);

router.post('/', aiLimit, validate({ body: s.evaluation }), handle(async (req, res) => {
  res.json(await service.evaluate(req.user.id, req.valid.body));
}));
router.get('/history', handle(async (req, res) => res.json({ history: await service.history(req.user.id) })));
router.get('/rubric/:lectureId', validate({ params: s.lectureParam }), handle(async (req, res) => {
  res.json(await service.objectives(req.valid.params.lectureId));
}));
router.get('/:id', validate({ params: s.idParam }), handle(async (req, res) => {
  res.json(await service.detail(req.user.id, req.valid.params.id));
}));

module.exports = router;
