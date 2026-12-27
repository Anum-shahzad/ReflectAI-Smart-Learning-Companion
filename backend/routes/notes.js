const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const { aiLimit } = require('../middleware/limits');
const service = require('../services/notes');

router.use(auth);

router.post('/generate', aiLimit, validate({ body: s.generateNotes }), handle(async (req, res) => {
  res.json(await service.generate(req.valid.body.topic));
}));
router.post('/save', validate({ body: s.saveNote }), handle(async (req, res) => {
  const { topic_name, generated_content } = req.valid.body;
  const id = await service.save(req.user.id, topic_name, generated_content);
  res.json({ id, message: 'Notes saved successfully' });
}));
router.get('/', handle(async (req, res) => res.json({ notes: await service.list(req.user.id) })));
router.get('/:id', validate({ params: s.idParam }), handle(async (req, res) => {
  res.json(await service.get(req.user.id, req.valid.params.id));
}));
router.delete('/:id', validate({ params: s.idParam }), handle(async (req, res) => {
  await service.remove(req.user.id, req.valid.params.id);
  res.json({ message: 'Note deleted' });
}));

module.exports = router;
