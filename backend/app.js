const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const cookieParser = require('cookie-parser');
const { errorHandler } = require('./lib/errors');

const authRoutes      = require('./routes/auth');
const evaluateRoutes  = require('./routes/evaluate');
const notesRoutes     = require('./routes/notes');
const chatRoutes      = require('./routes/chat');
const pathsRoutes     = require('./routes/paths');
const analyticsRoutes = require('./routes/analytics');
const mizuRoutes = require('./routes/mizu');
const learningRoutes = require('./routes/learning');

const app  = express();

if (process.env.TRUST_PROXY) app.set('trust proxy', 1); // set on hosts behind a proxy
const CLIENT_URL = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
app.use(helmet());
app.use(cors({ origin: CLIENT_URL, credentials: true }));
// Cookies are sent automatically, so refuse changes requested by other websites
app.use((req, res, next) => {
  const { origin } = req.headers;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && origin !== CLIENT_URL) {
    return res.status(403).json({ error: 'Request origin not allowed' });
  }
  next();
});
app.use(cookieParser());
app.use(express.json({ limit: '50kb' }));
app.use((req, res, next) => { req.body ||= {}; next(); });

app.use('/api/auth',      authRoutes);
app.use('/api/evaluate',  evaluateRoutes);
app.use('/api/notes',     notesRoutes);
app.use('/api/chat',      chatRoutes);
app.use('/api/paths',     pathsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/mizu',      mizuRoutes);
app.use('/api/learning',  learningRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

app.use(errorHandler);

module.exports = app;
