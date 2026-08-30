const allowedOrigins = [
  'https://codelabs.mxhl.in',
  'https://apply.codelabs.mxhl.in',
  'http://codelabs.mxhl.in',
  'http://apply.codelabs.mxhl.in',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5000'
];

const originGuard = (req, res, next) => {
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  // Allow same-origin/internal requests or check Origin/Referer header
  if (!origin && !referer) {
    return next(); // Same-origin direct browser loads
  }

  const requestOrigin = origin || (referer ? new URL(referer).origin : '');

  const isAllowed = allowedOrigins.some(o => {
    return requestOrigin === o || requestOrigin.endsWith('.vercel.app') || requestOrigin.endsWith('mxhl.in');
  });

  if (!isAllowed && process.env.NODE_ENV === 'production') {
    console.warn(`[Security Block] Rejected unauthorized request from: ${requestOrigin}`);
    return res.status(403).json({
      success: false,
      message: '403 Forbidden: Unauthorized origin. Requests are restricted to codelabs.mxhl.in and apply.codelabs.mxhl.in.'
    });
  }

  next();
};

module.exports = { originGuard, allowedOrigins };
