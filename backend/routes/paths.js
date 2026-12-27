const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const service = require('../services/learning');

router.use(auth);

router.get('/', handle(async (req, res) => res.json({ languages: await service.languages(req.user.id) })));
router.get('/search', validate({ query: s.lectureSearch }), handle(async (req, res) => {
  res.json(await service.search(req.user.id, req.valid.query));
}));
router.put('/lecture/:lectureId/bookmark', validate({ params: s.lectureParam }), handle(async (req, res) => {
  await service.bookmark(req.user.id, req.valid.params.lectureId, true);
  res.json({ bookmarked: true });
}));
router.delete('/lecture/:lectureId/bookmark', validate({ params: s.lectureParam }), handle(async (req, res) => {
  await service.bookmark(req.user.id, req.valid.params.lectureId, false);
  res.json({ bookmarked: false });
}));
router.get('/:langId/lectures', validate({ params: s.langParam }), handle(async (req, res) => {
  res.json(await service.lectures(req.user.id, req.valid.params.langId));
}));
router.get('/lecture/:lectureId', validate({ params: s.lectureParam }), handle(async (req, res) => {
  res.json(await service.lecture(req.user.id, req.valid.params.lectureId));
}));
router.post('/lecture/:lectureId/complete', validate({ params: s.lectureParam }), handle(async (req, res) => {
  await service.complete(req.user.id, req.valid.params.lectureId);
  res.json({ message: 'Lecture marked as complete' });
}));
router.get('/quiz/:lectureId', validate({ params: s.lectureParam }), handle(async (req, res) => {
  res.json(await service.quiz(req.valid.params.lectureId));
}));
router.post('/quiz/:quizId/submit', validate({ params: s.quizParam, body: s.quizAnswers }), handle(async (req, res) => {
  res.json(await service.submit(req.user.id, req.valid.params.quizId, req.valid.body.answers));
}));

module.exports = router;
