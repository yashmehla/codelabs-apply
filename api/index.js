const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('../server/config/db');
const { originGuard, allowedOrigins } = require('../server/middleware/originGuard');

dotenv.config();

const app = express();

// Connect to MongoDB Atlas
connectDB();

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app') || origin.endsWith('mxhl.in')) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key']
}));

app.use(originGuard);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Mount Routes
app.use('/api', require('../server/routes/applicationRoutes'));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'Vercel Serverless Gateway',
    service: 'CodeLABS Secure Apply System',
    timestamp: new Date().toISOString(),
    allowedDomains: ['codelabs.mxhl.in', 'apply.codelabs.mxhl.in']
  });
});

module.exports = app;
