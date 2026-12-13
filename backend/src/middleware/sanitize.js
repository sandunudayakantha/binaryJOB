// Minimal in-place removal of MongoDB operator keys ($-prefixed) and dotted keys
// from request data. This replaces the unmaintained express-mongo-sanitize
// package while keeping the same protective effect.
const isPlainObject = (value) => (
  value !== null
  && typeof value === 'object'
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
);

const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    for (const item of value) sanitizeValue(item);
    return;
  }
  if (!isPlainObject(value)) return;

  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete value[key];
      continue;
    }
    sanitizeValue(value[key]);
  }
};

export const mongoSanitize = () => (req, res, next) => {
  if (req.body) sanitizeValue(req.body);
  if (req.params) sanitizeValue(req.params);
  if (req.query) sanitizeValue(req.query);
  next();
};
