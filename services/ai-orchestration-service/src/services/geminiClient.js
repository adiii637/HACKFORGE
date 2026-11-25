import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Call Google Gemini REST API if valid key is available.
 * Returns parsed JSON or null if API key is placeholder/invalid or call fails.
 */
export async function callGemini(prompt, systemInstruction = '') {
  const apiKey = config.geminiApiKey;
  if (!apiKey || apiKey.startsWith('your_') || apiKey.length < 10) {
    return null;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${apiKey}`;

  const payload = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
    },
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      logger.warn(`Gemini API returned status ${response.status}`);
      return null;
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) return null;

    try {
      return JSON.parse(candidateText);
    } catch {
      return null;
    }
  } catch (err) {
    logger.warn(`Gemini API request failed: ${err.message}`);
    return null;
  }
}
