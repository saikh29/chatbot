require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Build a flexible CORS origin allowlist from env (comma-separated)
// Example: CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const envOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
  : [];
const allowedOrigins = [...new Set([...envOrigins, ...defaultOrigins])];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));

// Google AI Studio (Gemini) configuration — API key stays on the server ONLY
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.MODEL || 'gemini-3.5-flash-lite';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

if (!GEMINI_API_KEY) {
  console.warn('WARNING: GEMINI_API_KEY is not set. AI responses will fail.');
}

// Convert OpenAI-style messages to Gemini contents
function convertMessages(messages) {
  const systemPrompt = messages.find((m) => m.role === 'system')?.content || '';
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  // Prepend system prompt to the first user message (Gemini uses systemInstruction separately)
  if (systemPrompt && contents.length > 0 && contents[0].role === 'user') {
    contents[0].parts[0].text = systemPrompt + '\n\n' + contents[0].parts[0].text;
  } else if (systemPrompt) {
    contents.unshift({ role: 'user', parts: [{ text: systemPrompt }] });
  }

  return contents;
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running' });
});

// Proxy endpoint for chat completions (Google AI Studio / Gemini)
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const contents = convertMessages(messages);

    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini error:', response.status, errorText);
      return res.status(500).json({
        error: `Gemini API error (${response.status}). Please try again later.`,
      });
    }

    const data = await response.json();
    const aiReply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      'No response from AI.';

    res.json({ reply: aiReply });
  } catch (error) {
    console.error('Gemini error:', error.message);
    // Return the actual error message so the frontend can display it
    res.status(500).json({
      error: error.message || 'Failed to get AI response. Please try again later.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(`Allowed CORS origins: ${allowedOrigins.join(', ')}`);
});