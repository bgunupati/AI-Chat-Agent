const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const fs = require('fs-extra');
const path = require('path');

/**
 * Extract text content from uploaded document
 */
async function extractTextFromDocument(filePath, mimeType, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  try {
    if (ext === '.pdf' || mimeType === 'application/pdf') {
      const buffer = await fs.readFile(filePath);
      const data = await pdf(buffer);
      return data.text;
    }

    if (
      ext === '.docx' ||
      mimeType ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    }

    if (ext === '.doc' || mimeType === 'application/msword') {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    }

    if (
      ext === '.txt' ||
      mimeType === 'text/plain' ||
      mimeType === 'text/markdown' ||
      ext === '.md'
    ) {
      return await fs.readFile(filePath, 'utf8');
    }

    if (
      ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.go', '.rs', '.html', '.css', '.json'].includes(ext)
    ) {
      return await fs.readFile(filePath, 'utf8');
    }

    return null;
  } catch (error) {
    console.error('Error extracting text from document:', error.message);
    return null;
  }
}

module.exports = { extractTextFromDocument };
