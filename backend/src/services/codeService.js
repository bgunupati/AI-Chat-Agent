const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');
const archiver = require('archiver');
const { v4: uuidv4 } = require('uuid');

const GENERATED_DIR = process.env.GENERATED_DIR || './generated';

// Ensure generated directory exists
fs.ensureDirSync(GENERATED_DIR);

/**
 * Save generated code to file system
 */
async function saveGeneratedCode(code, language, filename, id) {
  const codeDir = path.join(GENERATED_DIR, id);
  fs.ensureDirSync(codeDir);

  const filePath = path.join(codeDir, filename);
  await fs.writeFile(filePath, code, 'utf8');

  return { filePath, codeDir };
}

/**
 * Build/compile code based on language
 */
async function buildCode(codeDir, language, filename) {
  const results = {
    success: false,
    output: '',
    errors: '',
    outputFile: null,
  };

  try {
    switch (language.toLowerCase()) {
      case 'javascript':
      case 'js':
      case 'nodejs': {
        // For JS, create a package and validate syntax
        const pkgJson = {
          name: 'generated-app',
          version: '1.0.0',
          main: filename,
        };
        await fs.writeFile(
          path.join(codeDir, 'package.json'),
          JSON.stringify(pkgJson, null, 2)
        );
        // Syntax check
        execSync(`node --check "${path.join(codeDir, filename)}"`, {
          timeout: 10000,
        });
        results.success = true;
        results.output = 'JavaScript syntax validated successfully';
        break;
      }

      case 'python':
      case 'py': {
        // Python syntax check
        execSync(`python3 -m py_compile "${path.join(codeDir, filename)}"`, {
          timeout: 10000,
        });
        results.success = true;
        results.output = 'Python syntax validated successfully';
        break;
      }

      case 'html': {
        results.success = true;
        results.output = 'HTML file ready';
        break;
      }

      default: {
        results.success = true;
        results.output = `Code saved as ${language} file`;
      }
    }
  } catch (error) {
    results.success = false;
    results.errors = error.message;
  }

  return results;
}

/**
 * Package code into a zip file
 */
async function packageCode(codeDir, outputName) {
  const outputPath = path.join(GENERATED_DIR, `${outputName}.zip`);

  return new Promise((resolve, reject) => {
    const output = require('fs').createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => resolve(outputPath));
    archive.on('error', reject);

    archive.pipe(output);
    archive.directory(codeDir, false);
    archive.finalize();
  });
}

/**
 * Extract code blocks from LLM response
 */
function extractCodeFromResponse(response) {
  const codeBlocks = [];
  const regex = /```(\w+)?\n?([\s\S]*?)```/g;
  let match;

  while ((match = regex.exec(response)) !== null) {
    const language = match[1] || 'text';
    const code = match[2].trim();
    if (code) {
      codeBlocks.push({ language, code });
    }
  }

  return codeBlocks;
}

module.exports = {
  saveGeneratedCode,
  buildCode,
  packageCode,
  extractCodeFromResponse,
  GENERATED_DIR,
};
