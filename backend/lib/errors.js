class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true; // safe to show to the user
  }
}

const notFound = (what) => new AppError(404, `${what} not found`);

// Express 4 doesn't catch rejected promises by itself
const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function errorHandler(err, req, res, next) {
  if (err.expose && err.status < 500) return res.status(err.status).json({ error: err.message });
  if (err.expose && err.status === 502) return res.status(502).json({ error: err.message });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'Invalid request' });
  console.error(`${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({ error: 'Server error' });
}

module.exports = { AppError, notFound, handle, errorHandler };
