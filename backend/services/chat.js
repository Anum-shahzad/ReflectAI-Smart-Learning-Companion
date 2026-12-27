const db = require('../config/db');
const chat = require('../repositories/chat');
const rubrics = require('../repositories/rubrics');
const tutor = require('./tutor');
const { complete } = require('../lib/groq');
const { MIZU_SYSTEM_PROMPT } = require('../lib/prompts');
const { notFound } = require('../lib/errors');

async function assertOwner(userId, id) {
  if (!(await chat.owns(userId, id))) throw notFound('Conversation');
}

async function send(userId, { message, conversation_id, lecture_id, exercise_id }) {
  if (conversation_id) await assertOwner(userId, conversation_id);
  // A conversation keeps the lecture it was started on
  const lectureId = conversation_id ? await chat.lectureOf(conversation_id) : lecture_id || null;
  if (!conversation_id && lectureId && !(await rubrics.lecture(lectureId))) throw notFound('Lecture');
  // History comes from the database, not from whatever the browser sends
  const past = conversation_id ? await chat.messages(conversation_id, 20) : [];
  const context = await tutor.context(userId, { lectureId, exerciseId: exercise_id, question: message, conversationId: conversation_id });

  const reply = await complete({
    messages: [
      { role: 'system', content: context ? `${MIZU_SYSTEM_PROMPT}\n\n${context}` : MIZU_SYSTEM_PROMPT },
      ...past.map(m => ({ role: m.role, content: m.message })),
      { role: 'user', content: message },
    ],
    temperature: 0.7,
    max_tokens: 2048,
  });

  // Saved only after the AI answers, so a failure leaves no half conversation behind
  const id = await db.withTransaction(async (conn) => {
    const title = message.length > 40 ? `${message.slice(0, 40)}…` : message;
    const cid = conversation_id || await chat.createConversation(userId, title, conn, lectureId);
    await chat.addMessage(userId, cid, 'user', message, conn);
    await chat.addMessage(userId, cid, 'assistant', reply, conn);
    return cid;
  });
  return { reply, conversation_id: id };
}

async function history(userId, id) {
  if (!id) return [];
  await assertOwner(userId, id);
  return chat.messages(id, 100);
}

async function remove(userId, id) {
  if (!(await chat.remove(userId, id))) throw notFound('Conversation');
}

module.exports = {
  send, history, remove,
  list: chat.conversations,
  removeAll: chat.removeAll,
  start: async (userId) => ({ id: await chat.createConversation(userId, 'New Chat'), title: 'New Chat' }),
};
