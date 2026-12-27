const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const practice = require('../services/practice');
const progress = require('../services/progress');
const { generate } = require('../services/generate');
const { aiLimit } = require('../middleware/limits');

router.use(auth);

router.get('/overview', handle(async (req, res) => res.json(await progress.overview(req.user.id))));
router.get('/lecture/:lectureId/exercises', validate({ params: s.lectureParam }), handle(async (req, res) => {
  res.json(await practice.list(req.user.id, req.valid.params.lectureId));
}));
router.post('/lecture/:lectureId/exercises', aiLimit, validate({ params: s.lectureParam }), handle(async (req, res) => {
  await generate(req.valid.params.lectureId);
  res.json(await practice.list(req.user.id, req.valid.params.lectureId));
}));
router.post('/exercises/:id/attempt', validate({ params: s.idParam, body: s.exerciseAnswer }), handle(async (req, res) => {
  res.json(await practice.attempt(req.user.id, req.valid.params.id, req.valid.body));
}));
router.post('/exercises/:id/reveal', validate({ params: s.idParam }), handle(async (req, res) => {
  res.json(await practice.reveal(req.user.id, req.valid.params.id));
}));

module.exports = router;
