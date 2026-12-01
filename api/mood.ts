import type { VercelRequest, VercelResponse } from '@vercel/node';
import { validateParameters } from '../src/core/validation.js';
import { createRateLimiter } from '../server/rateLimiter.js';

// The parameter schema documentation sent in the system prompt.
// Keep it in sync with the TapeParameters interface and range constants.
const PARAMETER_SCHEMA_DOC = `
Return a JSON object with exactly these fields (no extra keys):
{
  "lumaGainReduction": number,       // 0.0 – 1.0
  "chromaBandwidthMHz": number,      // 0.5 – 3.0
  "chromaBleedStrength": number,     // 0.0 – 1.0
  "trackingErrorStrength": number,   // 0.0 – 1.0
  "trackingJitterHz": number,        // 0.0 – 10.0
  "headSwitchingNoiseHeight": number, // integer 0 – 50
  "headSwitchingNoiseIntensity": number, // 0.0 – 1.0
  "dropoutFrequency": number,        // 0.0 – 1.0
  "dropoutSizePx": number,           // integer 1 – 100
  "dropoutCount": number,            // integer 0 – 50
  "wowFrequencyHz": number,          // 0.0 – 5.0
  "wowAmplitudePx": number,          // 0.0 – 20.0
  "dateStampEnabled": boolean,
  "dateStampText": string,           // max 20 characters
  "dateStampPositionX": number,      // 0.0 – 1.0
  "dateStampPositionY": number,      // 0.0 – 1.0
  "dateStampOpacity": number,        // 0.0 – 1.0
  "tapeHissGainDb": number,          // -60.0 – 0.0
  "wowFlutterDepth": number,         // 0.0 – 1.0
  "saturationAmount": number,        // 0.0 – 1.0
  "lowPassCutoffHz": number          // 1000.0 – 20000.0
}
`.trim();

const MAXIMUM_MOOD_LENGTH = 200;
const MAXIMUM_COMPLETION_TOKENS = 700;
const RATE_LIMIT_MAXIMUM_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MILLISECONDS = 60_000;
const UNKNOWN_CLIENT_KEY = 'unknown';

const moodRateLimiter = createRateLimiter(RATE_LIMIT_MAXIMUM_REQUESTS, RATE_LIMIT_WINDOW_MILLISECONDS);

export type MoodErrorCode =
  | 'MISSING_MOOD'
  | 'MOOD_TOO_LONG'
  | 'RATE_LIMITED'
  | 'INVALID_MOOD_TYPE'
  | 'MISSING_CONFIG'
  | 'MODEL_REQUEST_FAILED'
  | 'MALFORMED_RESPONSE'
  | 'VALIDATION_FAILED';

export type MoodErrorBody = {
  error: MoodErrorCode;
  details?: string;
};

export function validateMoodRequest(body: unknown): { mood: string } | { error: MoodErrorCode } {
  if (
    body === null ||
    typeof body !== 'object' ||
    !('mood' in body)
  ) {
    return { error: 'MISSING_MOOD' };
  }

  const { mood } = body as Record<string, unknown>;

  if (typeof mood !== 'string') {
    return { error: 'INVALID_MOOD_TYPE' };
  }

  if (mood.trim().length === 0) {
    return { error: 'MISSING_MOOD' };
  }

  if (mood.length > MAXIMUM_MOOD_LENGTH) {
    return { error: 'MOOD_TOO_LONG' };
  }

  return { mood };
}

export function validateEnvConfig(): {
  baseUrl: string;
  apiKey: string;
  modelName: string;
} | { error: MoodErrorCode } {
  const baseUrl = process.env['MOOD_MODEL_BASE_URL'];
  const apiKey = process.env['MOOD_MODEL_API_KEY'];
  const modelName = process.env['MOOD_MODEL_NAME'];

  if (!baseUrl || !apiKey || !modelName) {
    return { error: 'MISSING_CONFIG' };
  }

  return { baseUrl, apiKey, modelName };
}

export async function callChatCompletion(
  baseUrl: string,
  apiKey: string,
  modelName: string,
  mood: string
): Promise<{ content: string } | { error: MoodErrorCode; details: string }> {
  const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          {
            role: 'system',
            content: `You are a VHS tape degradation parameter generator. Given a mood description, respond with ONLY a JSON object matching the schema below. Do not include any explanation or markdown.\n\n${PARAMETER_SCHEMA_DOC}`,
          },
          {
            role: 'user',
            content: `Mood: ${mood}`,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
        max_tokens: MAXIMUM_COMPLETION_TOKENS,
      }),
    });
  } catch (networkError: unknown) {
    const details = networkError instanceof Error ? networkError.message : String(networkError);
    return { error: 'MODEL_REQUEST_FAILED', details };
  }

  if (!response.ok) {
    return {
      error: 'MODEL_REQUEST_FAILED',
      details: `HTTP ${response.status}`,
    };
  }

  let responseBody: unknown;
  try {
    responseBody = await response.json();
  } catch {
    return { error: 'MALFORMED_RESPONSE', details: 'Could not parse response as JSON' };
  }

  if (
    responseBody === null ||
    typeof responseBody !== 'object' ||
    !('choices' in responseBody)
  ) {
    return { error: 'MALFORMED_RESPONSE', details: 'Missing choices field' };
  }

  const choices = (responseBody as Record<string, unknown>)['choices'];
  if (!Array.isArray(choices) || choices.length === 0) {
    return { error: 'MALFORMED_RESPONSE', details: 'Empty choices array' };
  }

  const firstChoice = choices[0] as Record<string, unknown>;
  const message = firstChoice['message'] as Record<string, unknown> | undefined;
  const content = message?.['content'];

  if (typeof content !== 'string') {
    return { error: 'MALFORMED_RESPONSE', details: 'Missing message content' };
  }

  return { content };
}

export function parseAndValidateContent(
  content: string
): ReturnType<typeof validateParameters> | { error: MoodErrorCode; details: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return { error: 'MALFORMED_RESPONSE', details: 'Content is not valid JSON' };
  }

  return validateParameters(parsed);
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  const clientKey = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(',')[0]) ?? UNKNOWN_CLIENT_KEY;
  if (!moodRateLimiter.isAllowed(clientKey.trim(), Date.now())) {
    res.status(429).json({ error: 'RATE_LIMITED' } satisfies MoodErrorBody);
    return;
  }

  const requestValidation = validateMoodRequest(req.body);
  if ('error' in requestValidation) {
    res.status(400).json({ error: requestValidation.error } satisfies MoodErrorBody);
    return;
  }

  const envValidation = validateEnvConfig();
  if ('error' in envValidation) {
    res.status(503).json({ error: envValidation.error } satisfies MoodErrorBody);
    return;
  }

  const completionResult = await callChatCompletion(
    envValidation.baseUrl,
    envValidation.apiKey,
    envValidation.modelName,
    requestValidation.mood
  );

  if ('error' in completionResult) {
    const statusCode = completionResult.error === 'MODEL_REQUEST_FAILED' ? 502 : 422;
    res.status(statusCode).json({
      error: completionResult.error,
      details: completionResult.details,
    } satisfies MoodErrorBody);
    return;
  }

  const validationResult = parseAndValidateContent(completionResult.content);

  if ('error' in validationResult) {
    res.status(422).json({
      error: validationResult.error,
      details: validationResult.details,
    } satisfies MoodErrorBody);
    return;
  }

  if (!validationResult.success) {
    res.status(422).json({
      error: 'VALIDATION_FAILED',
      details: validationResult.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; '),
    } satisfies MoodErrorBody);
    return;
  }

  res.status(200).json(validationResult.data);
}
