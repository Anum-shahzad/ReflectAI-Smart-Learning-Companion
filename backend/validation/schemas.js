const { z } = require('zod');

const text = (max, min = 1) =>
  z.string({ error: (issue) => (issue.input === undefined ? 'is required' : 'must be text') })
    .trim().min(min, min > 1 ? `needs at least ${min} characters` : 'is required').max(max, `is too long (max ${max})`);
const id = z.coerce.number({ error: 'must be a number' }).int().positive();
const email = text(191).toLowerCase().pipe(z.email('is not a valid email'));
const score = z.number().min(0).max(100);

module.exports = {
  idParam: z.object({ id }),
  langParam: z.object({ langId: id }),
  lectureParam: z.object({ lectureId: id }),
  quizParam: z.object({ quizId: id }),
  register: z.object({
    name: text(100),
    email,
    // bcrypt ignores everything after 72 bytes
    password: z.string().min(8, 'needs at least 8 characters').refine(p => Buffer.byteLength(p) <= 72, 'is too long'),
  }),
  login: z.object({ email: text(191).toLowerCase(), password: z.string().min(1, 'is required').max(200) }),
  profile: z.object({ name: text(100) }),
  evaluation: z.object({ topic: text(200).optional(), explanation: text(5000, 20), lecture_id: id.nullish() })
    .refine(v => v.topic || v.lecture_id, { message: 'is required', path: ['topic'] }),
  generateNotes: z.object({ topic: text(200, 2) }),
  saveNote: z.object({ topic_name: text(200), generated_content: text(40000) }),
  chatMessage: z.object({ message: text(4000), conversation_id: id.nullish(), lecture_id: id.nullish(), exercise_id: id.nullish() }),
  conversationList: z.object({ lecture_id: id.optional() }),
  lectureSearch: z.object({
    q: z.string().trim().max(100).default(''),
    language: id.optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    bookmarked: z.enum(['1']).optional(),
    page: z.coerce.number().int().min(1).max(100).default(1),
  }),
  exerciseAnswer: z.object({
    choice: z.number().int().min(0).max(10).optional(),
    output: z.string().max(2000).optional(),
    code: z.string().max(5000).optional(),
    passed: z.array(z.boolean()).max(20).optional(),
  }),
  conversationQuery: z.object({ conversation_id: id.optional() }),
  quizAnswers: z.object({ answers: z.record(z.string(), z.enum(['A', 'B', 'C', 'D'])) }),
  mizu: z.object({
    trigger: z.enum(['eval_result', 'notes_generated']),
    data: z.object({ topic: text(200), accuracy: score.optional(), clarity: score.optional(), depth: score.optional() }),
  }),
  analyticsQuery: z.object({ tzOffset: z.coerce.number().int().min(-840).max(840).default(0) }),
};
