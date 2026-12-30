const { rateLimit } = require('express-rate-limit');

/** After 10 failed logins, the address has to wait. Successful logins do not count. */
module.exports = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many failed logins. Try again in 15 minutes.' }
});
