require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS
app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://localhost:5173',
    ],
    credentials: true,
  })
);

// Logging
app.use(morgan('dev'));

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/generated', express.static(path.join(__dirname, '../generated')));

// Routes
const healthRouter = require('./routes/health');
const chatRouter = require('./routes/chat');
const documentsRouter = require('./routes/documents');
const codeRouter = require('./routes/code');
const learningsRouter = require('./routes/learnings');

app.use('/api/health', healthRouter);
app.use('/api/chat', chatRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/code', codeRouter);
app.use('/api/learnings', learningsRouter);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'AI Agent API Server',
    version: '1.0.0',
    model: process.env.MODEL_NAME || 'llama3.2:3B-Q4_0',
    endpoints: {
      health: '/api/health',
      modelHealth: '/api/health/model',
      chat: '/api/chat/conversations',
      documents: '/api/documents',
      code: '/api/code',
      learnings: '/api/learnings',
    },
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║       AI Agent Backend Server         ║
╠════════════════════════════════════════╣
║  Port:    ${PORT}                        ║
║  Model:   ${(process.env.MODEL_NAME || 'llama3.2:3B-Q4_0').substring(0,25).padEnd(25)}  ║
║  Base URL: ${(process.env.OPENAI_BASE_URL || 'http://localhost:12434/v1').substring(0,24).padEnd(24)} ║
╚════════════════════════════════════════╝
  `);
});

module.exports = app;
