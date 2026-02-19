const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');
const { extractTextFromDocument } = require('../services/documentService');

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
fs.ensureDirSync(UPLOAD_DIR);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown',
    'text/javascript',
    'application/json',
    'text/html',
    'text/css',
    'text/x-python',
  ];

  const allowedExts = [
    '.pdf', '.doc', '.docx', '.txt', '.md', '.js', '.ts',
    '.py', '.java', '.cpp', '.c', '.go', '.rs', '.html',
    '.css', '.json', '.yaml', '.yml',
  ];

  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedTypes.includes(file.mimetype) || allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`File type not supported: ${file.mimetype}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 },
});

// Upload document
router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No file uploaded' });
  }

  try {
    const id = uuidv4();
    const { filename, originalname, mimetype, size, path: filePath } = req.file;

    // Extract text content
    const content = await extractTextFromDocument(filePath, mimetype, originalname);

    db.prepare(
      `INSERT INTO documents (id, filename, original_name, file_path, file_type, file_size, content, processed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, filename, originalname, filePath, mimetype, size, content, content ? 1 : 0);

    res.json({
      success: true,
      data: {
        id,
        filename,
        originalName: originalname,
        fileType: mimetype,
        fileSize: size,
        hasContent: !!content,
        contentPreview: content ? content.substring(0, 200) + '...' : null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all documents
router.get('/', (req, res) => {
  try {
    const documents = db
      .prepare(
        `SELECT id, filename, original_name, file_type, file_size, processed, created_at
         FROM documents ORDER BY created_at DESC`
      )
      .all();
    res.json({ success: true, data: documents });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get document content (for use as context)
router.get('/:id/content', (req, res) => {
  try {
    const doc = db
      .prepare('SELECT id, original_name, content FROM documents WHERE id = ?')
      .get(req.params.id);

    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    res.json({ success: true, data: doc });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete document
router.delete('/:id', async (req, res) => {
  try {
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    // Delete file
    await fs.remove(doc.file_path).catch(() => {});
    db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);

    res.json({ success: true, message: 'Document deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
