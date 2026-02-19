const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');
const codeService = require('../services/codeService');
const llmService = require('../services/llmService');

// Get all generated code
router.get('/', (req, res) => {
  try {
    const codes = db
      .prepare(
        'SELECT id, conversation_id, language, filename, compiled, output_path, created_at FROM generated_code ORDER BY created_at DESC'
      )
      .all();
    res.json({ success: true, data: codes });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate code from prompt
router.post('/generate', async (req, res) => {
  const { prompt, language = 'javascript', conversationId } = req.body;

  if (!prompt) {
    return res.status(400).json({ success: false, error: 'Prompt is required' });
  }

  try {
    const systemPrompt = `You are an expert software developer. Generate clean, well-commented ${language} code.
Always wrap code in proper code blocks with the language specifier.
Generate complete, runnable code unless otherwise specified.`;

    const response = await llmService.chatCompletion([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ]);

    const content = response.choices[0]?.message?.content || '';
    const codeBlocks = codeService.extractCodeFromResponse(content);

    const savedCodes = [];
    const cId = conversationId || uuidv4();

    for (const block of codeBlocks) {
      const codeId = uuidv4();
      const filename = generateFilename(block.language || language);

      await codeService.saveGeneratedCode(block.code, block.language, filename, codeId);

      db.prepare(
        'INSERT INTO generated_code (id, conversation_id, language, filename, code) VALUES (?, ?, ?, ?, ?)'
      ).run(codeId, cId, block.language || language, filename, block.code);

      savedCodes.push({ id: codeId, language: block.language, filename, code: block.code });
    }

    res.json({
      success: true,
      data: {
        prompt,
        response: content,
        savedCodes,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Build and compile code
router.post('/:id/build', async (req, res) => {
  try {
    const codeRecord = db
      .prepare('SELECT * FROM generated_code WHERE id = ?')
      .get(req.params.id);

    if (!codeRecord) {
      return res.status(404).json({ success: false, error: 'Code not found' });
    }

    const codeDir = path.join(codeService.GENERATED_DIR, codeRecord.id);
    fs.ensureDirSync(codeDir);
    await fs.writeFile(path.join(codeDir, codeRecord.filename), codeRecord.code);

    const buildResult = await codeService.buildCode(
      codeDir,
      codeRecord.language,
      codeRecord.filename
    );

    db.prepare('UPDATE generated_code SET compiled = ? WHERE id = ?').run(
      buildResult.success ? 1 : 0,
      codeRecord.id
    );

    res.json({ success: true, data: buildResult });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Package code into zip
router.post('/:id/package', async (req, res) => {
  try {
    const codeRecord = db
      .prepare('SELECT * FROM generated_code WHERE id = ?')
      .get(req.params.id);

    if (!codeRecord) {
      return res.status(404).json({ success: false, error: 'Code not found' });
    }

    const codeDir = path.join(codeService.GENERATED_DIR, codeRecord.id);
    fs.ensureDirSync(codeDir);
    await fs.writeFile(path.join(codeDir, codeRecord.filename), codeRecord.code);

    const outputPath = await codeService.packageCode(codeDir, `package_${codeRecord.id}`);

    db.prepare('UPDATE generated_code SET output_path = ? WHERE id = ?').run(
      outputPath,
      codeRecord.id
    );

    res.json({
      success: true,
      data: {
        outputPath,
        filename: path.basename(outputPath),
        downloadUrl: `/api/code/${codeRecord.id}/download`,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Download packaged code
router.get('/:id/download', (req, res) => {
  try {
    const codeRecord = db
      .prepare('SELECT * FROM generated_code WHERE id = ?')
      .get(req.params.id);

    if (!codeRecord || !codeRecord.output_path) {
      return res.status(404).json({ success: false, error: 'Package not found. Build first.' });
    }

    res.download(codeRecord.output_path, path.basename(codeRecord.output_path));
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get code by ID
router.get('/:id', (req, res) => {
  try {
    const code = db.prepare('SELECT * FROM generated_code WHERE id = ?').get(req.params.id);
    if (!code) {
      return res.status(404).json({ success: false, error: 'Code not found' });
    }
    res.json({ success: true, data: code });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

function generateFilename(language) {
  const extensions = {
    javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts',
    python: 'py', py: 'py', java: 'java', cpp: 'cpp', c: 'c',
    go: 'go', rust: 'rs', html: 'html', css: 'css', bash: 'sh',
    shell: 'sh', sql: 'sql', json: 'json',
  };
  const ext = extensions[language?.toLowerCase()] || 'txt';
  return `generated_${Date.now()}.${ext}`;
}

module.exports = router;
