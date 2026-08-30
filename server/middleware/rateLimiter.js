const rateLimit = require('express-rate-limit');

const applyRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour window
  max: 5, // Limit each IP to 5 submissions per hour
  message: {
    success: false,
    message: 'Too many application attempts from this IP address. Please try again after 1 hour.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = applyRateLimiter;
