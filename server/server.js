const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { originGuard, allowedOrigins } = require('./middleware/originGuard');

dotenv.config();

const app = express();

// Connect to MongoDB Atlas Forms Database
connectDB();

// Origin Firewall & CORS
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app') || origin.endsWith('mxhl.in')) {
      callback(null, true);
    } else {
      callback(null, true); // Permissive in dev, originGuard handles strict production validation
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key']
}));

app.use(originGuard);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Mount Application Routes
app.use('/api', require('./routes/applicationRoutes'));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'CodeLABS Secure Application Gateway',
    timestamp: new Date().toISOString(),
    allowedDomains: ['codelabs.mxhl.in', 'apply.codelabs.mxhl.in']
  });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`[CodeLABS Apply Gateway] Server listening on port ${PORT}`);
});

module.exports = app;
