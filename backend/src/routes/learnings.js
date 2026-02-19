const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');

// Get all learnings
router.get('/', (req, res) => {
  try {
    const learnings = db
      .prepare('SELECT * FROM llm_learnings ORDER BY updated_at DESC')
      .all();
    res.json({ success: true, data: learnings });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add learning manually
router.post('/', (req, res) => {
  const { key, value, source = 'manual' } = req.body;
  if (!key || !value) {
    return res.status(400).json({ success: false, error: 'Key and value required' });
  }

  try {
    const id = uuidv4();
    db.prepare(
      'INSERT INTO llm_learnings (id, key, value, source) VALUES (?, ?, ?, ?)'
    ).run(id, key, value, source);
    res.json({ success: true, data: { id, key, value, source } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete learning
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM llm_learnings WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Learning deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
