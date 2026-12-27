const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { handle } = require('../lib/errors');
const s = require('../validation/schemas');
const { aiLimit } = require('../middleware/limits');
const service = require('../services/chat');

router.use(auth);

router.post('/', aiLimit, validate({ body: s.chatMessage }), handle(async (req, res) => {
  res.json(await service.send(req.user.id, req.valid.body));
}));
router.post('/conversations', handle(async (req, res) => res.json(await service.start(req.user.id))));
router.get('/conversations', validate({ query: s.conversationList }), handle(async (req, res) => {
  res.json({ conversations: await service.list(req.user.id, req.valid.query.lecture_id) });
}));
router.get('/history', validate({ query: s.conversationQuery }), handle(async (req, res) => {
  res.json({ history: await service.history(req.user.id, req.valid.query.conversation_id) });
}));
router.delete('/conversations/:id', validate({ params: s.idParam }), handle(async (req, res) => {
  await service.remove(req.user.id, req.valid.params.id);
  res.json({ message: 'Conversation deleted' });
}));
router.delete('/history', handle(async (req, res) => {
  await service.removeAll(req.user.id);
  res.json({ message: 'Chat history cleared' });
}));

module.exports = router;
