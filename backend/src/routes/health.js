const express = require('express');
const router = express.Router();
const db = require('../models/database');
const llmService = require('../services/llmService');

// Application health check
router.get('/', (req, res) => {
  try {
    // Quick DB check
    db.prepare('SELECT 1').get();
    res.json({
      success: true,
      status: 'healthy',
      service: 'AI Agent Backend',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      error: error.message,
    });
  }
});

// LLM model health check
router.get('/model', async (req, res) => {
  try {
    const health = await llmService.checkModelHealth();

    // Log health check to DB
    db.prepare(
      'INSERT INTO model_health_logs (status, response_time, details) VALUES (?, ?, ?)'
    ).run(
      health.status,
      health.responseTime,
      JSON.stringify(health)
    );

    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json({
      success: health.status === 'healthy',
      ...health,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'error',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// Model health history
router.get('/model/history', (req, res) => {
  try {
    const logs = db
      .prepare(
        'SELECT * FROM model_health_logs ORDER BY checked_at DESC LIMIT 50'
      )
      .all();
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// System stats
router.get('/stats', (req, res) => {
  try {
    const stats = {
      conversations: db.prepare('SELECT COUNT(*) as count FROM conversations').get().count,
      messages: db.prepare('SELECT COUNT(*) as count FROM messages').get().count,
      documents: db.prepare('SELECT COUNT(*) as count FROM documents').get().count,
      learnings: db.prepare('SELECT COUNT(*) as count FROM llm_learnings').get().count,
      generatedCode: db.prepare('SELECT COUNT(*) as count FROM generated_code').get().count,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      model: llmService.MODEL_NAME,
      baseUrl: process.env.OPENAI_BASE_URL,
    };
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
