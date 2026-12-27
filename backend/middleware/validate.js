const { AppError } = require('../lib/errors');

// validate({ body, params, query }) checks the request and puts clean values in req.valid
module.exports = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const { path, message } = result.error.issues[0];
      return next(new AppError(400, path.length ? `${path.join('.')}: ${message}` : message));
    }
    req.valid[part] = result.data;
  }
  next();
};
