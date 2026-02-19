const OpenAI = require('openai');

let client = null;

function getClient() {
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'not-required',
      baseURL: process.env.OPENAI_BASE_URL || 'http://localhost:12434/v1',
    });
  }
  return client;
}

const MODEL_NAME = process.env.MODEL_NAME || 'llama3.2:3B-Q4_0';

/**
 * Send a chat completion request to the Docker-hosted LLM
 */
async function chatCompletion(messages, options = {}) {
  const openai = getClient();

  const response = await openai.chat.completions.create({
    model: MODEL_NAME,
    messages,
    temperature: options.temperature || 0.7,
    max_tokens: options.max_tokens || 2048,
    stream: options.stream || false,
    ...options.extra,
  });

  return response;
}

/**
 * Stream chat completion
 */
async function streamChatCompletion(messages, options = {}) {
  const openai = getClient();

  const stream = await openai.chat.completions.create({
    model: MODEL_NAME,
    messages,
    temperature: options.temperature || 0.7,
    max_tokens: options.max_tokens || 2048,
    stream: true,
  });

  return stream;
}

/**
 * Check health of the LLM model
 */
async function checkModelHealth() {
  const startTime = Date.now();
  const healthUrl = process.env.MODEL_HEALTH_URL || 'http://localhost:12434/health';
  const baseUrl = process.env.OPENAI_BASE_URL || 'http://localhost:12434/v1';

  try {
    // Try the health endpoint first
    const healthResponse = await fetch(healthUrl, {
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);

    if (healthResponse && healthResponse.ok) {
      const responseTime = Date.now() - startTime;
      return {
        status: 'healthy',
        model: MODEL_NAME,
        responseTime,
        baseUrl,
        details: await healthResponse.json().catch(() => ({ message: 'OK' })),
      };
    }

    // Fallback: try models endpoint
    const modelsResponse = await fetch(`${baseUrl}/models`, {
      signal: AbortSignal.timeout(5000),
    });

    const responseTime = Date.now() - startTime;

    if (modelsResponse.ok) {
      const modelsData = await modelsResponse.json();
      return {
        status: 'healthy',
        model: MODEL_NAME,
        responseTime,
        baseUrl,
        details: { models: modelsData },
      };
    }

    throw new Error(`HTTP ${modelsResponse.status}`);
  } catch (error) {
    const responseTime = Date.now() - startTime;
    return {
      status: 'unhealthy',
      model: MODEL_NAME,
      responseTime,
      baseUrl,
      error: error.message,
    };
  }
}

/**
 * Extract learnings from a conversation
 */
async function extractLearnings(conversation) {
  const openai = getClient();

  const systemPrompt = `You are an AI that extracts key learnings, facts, and preferences from conversations.
Extract important information in JSON format with keys and values.
Return ONLY a JSON array like: [{"key": "user_preference", "value": "prefers TypeScript"}]`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Extract learnings from this conversation:\n${JSON.stringify(conversation)}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 512,
    });

    const content = response.choices[0]?.message?.content || '[]';
    // Parse JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return [];
  } catch (error) {
    console.error('Error extracting learnings:', error.message);
    return [];
  }
}

module.exports = {
  chatCompletion,
  streamChatCompletion,
  checkModelHealth,
  extractLearnings,
  MODEL_NAME,
};
