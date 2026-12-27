// One place to change the Groq model. Override with GROQ_MODEL in .env
module.exports = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
