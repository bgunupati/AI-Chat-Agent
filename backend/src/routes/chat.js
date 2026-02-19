const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');
const llmService = require('../services/llmService');
const codeService = require('../services/codeService');

// Get all conversations
router.get('/conversations', (req, res) => {
  try {
    const conversations = db
      .prepare(
        `SELECT c.*, COUNT(m.id) as message_count 
         FROM conversations c 
         LEFT JOIN messages m ON c.id = m.conversation_id 
         GROUP BY c.id 
         ORDER BY c.updated_at DESC`
      )
      .all();
    res.json({ success: true, data: conversations });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create new conversation
router.post('/conversations', (req, res) => {
  try {
    const id = uuidv4();
    const { title = 'New Conversation' } = req.body;
    db.prepare('INSERT INTO conversations (id, title) VALUES (?, ?)').run(id, title);
    const conversation = db.prepare('SELECT * FROM conversations WHERE id = ?').get(id);
    res.json({ success: true, data: conversation });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get conversation messages
router.get('/conversations/:id/messages', (req, res) => {
  try {
    const messages = db
      .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
      .all(req.params.id);
    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete conversation
router.delete('/conversations/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM conversations WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Conversation deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Send message and get LLM response
router.post('/conversations/:id/messages', async (req, res) => {
  const { id: conversationId } = req.params;
  const { message, systemPrompt, documentContext } = req.body;

  if (!message?.trim()) {
    return res.status(400).json({ success: false, error: 'Message is required' });
  }

  try {
    // Ensure conversation exists
    let conversation = db.prepare('SELECT * FROM conversations WHERE id = ?').get(conversationId);
    if (!conversation) {
      db.prepare('INSERT INTO conversations (id, title) VALUES (?, ?)').run(
        conversationId,
        message.substring(0, 50) + (message.length > 50 ? '...' : '')
      );
    }

    // Save user message
    const userMessageId = uuidv4();
    db.prepare(
      'INSERT INTO messages (id, conversation_id, role, content, model) VALUES (?, ?, ?, ?, ?)'
    ).run(userMessageId, conversationId, 'user', message, llmService.MODEL_NAME);

    // Build messages array for LLM
    const historyMessages = db
      .prepare(
        'SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 20'
      )
      .all(conversationId);

    // Get relevant learnings
    const learnings = db.prepare('SELECT key, value FROM llm_learnings LIMIT 10').all();

    const systemMessage = {
      role: 'system',
      content:
        systemPrompt ||
        `You are a helpful AI coding assistant with expertise in software development. 
You can generate source code, explain concepts, and help with technical problems.
${learnings.length > 0 ? `\nContext from previous learnings:\n${learnings.map(l => `- ${l.key}: ${l.value}`).join('\n')}` : ''}
${documentContext ? `\nDocument context:\n${documentContext.substring(0, 2000)}` : ''}
When generating code, always use proper code blocks with language specifiers.`,
    };

    const llmMessages = [systemMessage, ...historyMessages];

    // Call LLM
    const response = await llmService.chatCompletion(llmMessages);
    const assistantContent = response.choices[0]?.message?.content || 'No response';
    const tokensUsed = response.usage?.total_tokens || 0;

    // Save assistant message
    const assistantMessageId = uuidv4();
    db.prepare(
      'INSERT INTO messages (id, conversation_id, role, content, tokens_used, model) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      assistantMessageId,
      conversationId,
      'assistant',
      assistantContent,
      tokensUsed,
      llmService.MODEL_NAME
    );

    // Update conversation timestamp
    db.prepare('UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      conversationId
    );

    // Extract and save code if present
    const codeBlocks = codeService.extractCodeFromResponse(assistantContent);
    const savedCode = [];

    for (const block of codeBlocks) {
      if (
        block.language !== 'text' &&
        block.language !== 'plaintext' &&
        block.code.length > 10
      ) {
        const codeId = uuidv4();
        const filename = generateFilename(block.language);

        const { filePath } = await codeService.saveGeneratedCode(
          block.code,
          block.language,
          filename,
          codeId
        );

        db.prepare(
          'INSERT INTO generated_code (id, conversation_id, language, filename, code) VALUES (?, ?, ?, ?, ?)'
        ).run(codeId, conversationId, block.language, filename, block.code);

        savedCode.push({ id: codeId, language: block.language, filename });
      }
    }

    // Async extract learnings (don't wait)
    extractAndSaveLearnings(conversationId, historyMessages, assistantContent);

    res.json({
      success: true,
      data: {
        userMessage: {
          id: userMessageId,
          role: 'user',
          content: message,
          created_at: new Date().toISOString(),
        },
        assistantMessage: {
          id: assistantMessageId,
          role: 'assistant',
          content: assistantContent,
          tokens_used: tokensUsed,
          model: llmService.MODEL_NAME,
          created_at: new Date().toISOString(),
        },
        savedCode,
      },
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Stream message endpoint
router.post('/conversations/:id/stream', async (req, res) => {
  const { id: conversationId } = req.params;
  const { message, systemPrompt, documentContext } = req.body;

  if (!message?.trim()) {
    return res.status(400).json({ success: false, error: 'Message is required' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  try {
    // Ensure conversation exists
    let conversation = db.prepare('SELECT * FROM conversations WHERE id = ?').get(conversationId);
    if (!conversation) {
      db.prepare('INSERT INTO conversations (id, title) VALUES (?, ?)').run(
        conversationId,
        message.substring(0, 50)
      );
    }

    // Save user message
    const userMessageId = uuidv4();
    db.prepare(
      'INSERT INTO messages (id, conversation_id, role, content, model) VALUES (?, ?, ?, ?, ?)'
    ).run(userMessageId, conversationId, 'user', message, llmService.MODEL_NAME);

    const historyMessages = db
      .prepare(
        'SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 20'
      )
      .all(conversationId);

    const learnings = db.prepare('SELECT key, value FROM llm_learnings LIMIT 10').all();

    const systemMessage = {
      role: 'system',
      content:
        systemPrompt ||
        `You are a helpful AI coding assistant. You can generate source code, explain concepts, and help with technical problems.
${learnings.length > 0 ? `\nPrevious learnings:\n${learnings.map(l => `- ${l.key}: ${l.value}`).join('\n')}` : ''}
${documentContext ? `\nDocument context:\n${documentContext.substring(0, 2000)}` : ''}`,
    };

    const llmMessages = [systemMessage, ...historyMessages];
    const stream = await llmService.streamChatCompletion(llmMessages);

    let fullContent = '';

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || '';
      if (delta) {
        fullContent += delta;
        res.write(`data: ${JSON.stringify({ content: delta, done: false })}\n\n`);
      }
    }

    // Save assistant message
    const assistantMessageId = uuidv4();
    db.prepare(
      'INSERT INTO messages (id, conversation_id, role, content, model) VALUES (?, ?, ?, ?, ?)'
    ).run(assistantMessageId, conversationId, 'assistant', fullContent, llmService.MODEL_NAME);

    db.prepare('UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      conversationId
    );

    res.write(
      `data: ${JSON.stringify({ content: '', done: true, messageId: assistantMessageId })}\n\n`
    );
    res.end();
  } catch (error) {
    console.error('Stream error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message, done: true })}\n\n`);
    res.end();
  }
});

// Helper functions
function generateFilename(language) {
  const extensions = {
    javascript: 'js',
    js: 'js',
    typescript: 'ts',
    ts: 'ts',
    python: 'py',
    py: 'py',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    go: 'go',
    rust: 'rs',
    html: 'html',
    css: 'css',
    bash: 'sh',
    shell: 'sh',
    sql: 'sql',
    json: 'json',
    yaml: 'yml',
  };
  const ext = extensions[language.toLowerCase()] || 'txt';
  return `code_${Date.now()}.${ext}`;
}

async function extractAndSaveLearnings(conversationId, messages, latestResponse) {
  try {
    const recentMessages = [...messages.slice(-4), { role: 'assistant', content: latestResponse }];
    const learnings = await llmService.extractLearnings(recentMessages);

    for (const learning of learnings) {
      if (learning.key && learning.value) {
        const id = uuidv4();
        db.prepare(
          `INSERT OR REPLACE INTO llm_learnings (id, conversation_id, key, value) 
           VALUES (?, ?, ?, ?)`
        ).run(id, conversationId, learning.key, learning.value);
      }
    }
  } catch (error) {
    // Silent fail - learnings are supplementary
  }
}

module.exports = router;
