import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  validateMoodRequest,
  validateEnvConfig,
  callChatCompletion,
  parseAndValidateContent,
} from '../../api/mood';
import { PRESET_MINT_CONDITION } from '@/core/parameters';

// ─── Task 10.1: Request validation ───────────────────────────────────────────

describe('validateMoodRequest', () => {
  it('returns MISSING_MOOD when body is null', () => {
    const result = validateMoodRequest(null);
    expect(result).toEqual({ error: 'MISSING_MOOD' });
  });

  it('returns MISSING_MOOD when body has no mood field', () => {
    const result = validateMoodRequest({ other: 'value' });
    expect(result).toEqual({ error: 'MISSING_MOOD' });
  });

  it('returns MISSING_MOOD when mood is an empty string', () => {
    const result = validateMoodRequest({ mood: '   ' });
    expect(result).toEqual({ error: 'MISSING_MOOD' });
  });

  it('returns INVALID_MOOD_TYPE when mood is not a string', () => {
    const result = validateMoodRequest({ mood: 42 });
    expect(result).toEqual({ error: 'INVALID_MOOD_TYPE' });
  });

  it('returns INVALID_MOOD_TYPE when mood is null', () => {
    const result = validateMoodRequest({ mood: null });
    expect(result).toEqual({ error: 'INVALID_MOOD_TYPE' });
  });

  it('returns the mood string when valid', () => {
    const result = validateMoodRequest({ mood: 'a haunted hallway' });
    expect(result).toEqual({ mood: 'a haunted hallway' });
  });

  it('accepts non-empty strings with surrounding whitespace', () => {
    const result = validateMoodRequest({ mood: '  creepy  ' });
    expect(result).toEqual({ mood: '  creepy  ' });
  });
});

// ─── Task 10.2: Environment variable validation ───────────────────────────────

describe('validateEnvConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns MISSING_CONFIG when MOOD_MODEL_BASE_URL is absent', () => {
    delete process.env['MOOD_MODEL_BASE_URL'];
    process.env['MOOD_MODEL_API_KEY'] = 'key';
    process.env['MOOD_MODEL_NAME'] = 'model';
    const result = validateEnvConfig();
    expect(result).toEqual({ error: 'MISSING_CONFIG' });
  });

  it('returns MISSING_CONFIG when MOOD_MODEL_API_KEY is absent', () => {
    process.env['MOOD_MODEL_BASE_URL'] = 'https://api.example.com';
    delete process.env['MOOD_MODEL_API_KEY'];
    process.env['MOOD_MODEL_NAME'] = 'model';
    const result = validateEnvConfig();
    expect(result).toEqual({ error: 'MISSING_CONFIG' });
  });

  it('returns MISSING_CONFIG when MOOD_MODEL_NAME is absent', () => {
    process.env['MOOD_MODEL_BASE_URL'] = 'https://api.example.com';
    process.env['MOOD_MODEL_API_KEY'] = 'key';
    delete process.env['MOOD_MODEL_NAME'];
    const result = validateEnvConfig();
    expect(result).toEqual({ error: 'MISSING_CONFIG' });
  });

  it('returns config object when all env vars are set', () => {
    process.env['MOOD_MODEL_BASE_URL'] = 'https://api.example.com';
    process.env['MOOD_MODEL_API_KEY'] = 'my-key';
    process.env['MOOD_MODEL_NAME'] = 'gpt-4';
    const result = validateEnvConfig();
    expect(result).toEqual({
      baseUrl: 'https://api.example.com',
      apiKey: 'my-key',
      modelName: 'gpt-4',
    });
  });
});

// ─── Task 10.3: Chat completion call ─────────────────────────────────────────

function makeOkFetchResponse(content: string) {
  const body = JSON.stringify({
    choices: [{ message: { role: 'assistant', content } }],
  });
  return Promise.resolve(
    new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } })
  );
}

function makeHttpErrorFetchResponse(status: number) {
  return Promise.resolve(new Response('', { status }));
}

describe('callChatCompletion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns content on a successful response', async () => {
    vi.stubGlobal('fetch', vi.fn(() => makeOkFetchResponse('{"foo": 1}')));
    const result = await callChatCompletion('https://api.example.com', 'key', 'model', 'creepy');
    expect(result).toEqual({ content: '{"foo": 1}' });
  });

  it('returns MODEL_REQUEST_FAILED when fetch throws a network error', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('network down'))));
    const result = await callChatCompletion('https://api.example.com', 'key', 'model', 'creepy');
    expect(result).toMatchObject({ error: 'MODEL_REQUEST_FAILED', details: 'network down' });
  });

  it('returns MODEL_REQUEST_FAILED on a non-OK HTTP response', async () => {
    vi.stubGlobal('fetch', vi.fn(() => makeHttpErrorFetchResponse(500)));
    const result = await callChatCompletion('https://api.example.com', 'key', 'model', 'creepy');
    expect(result).toMatchObject({ error: 'MODEL_REQUEST_FAILED' });
  });

  it('returns MALFORMED_RESPONSE when choices array is empty', async () => {
    const body = JSON.stringify({ choices: [] });
    vi.stubGlobal('fetch', vi.fn(() =>
      Promise.resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } }))
    ));
    const result = await callChatCompletion('https://api.example.com', 'key', 'model', 'creepy');
    expect(result).toMatchObject({ error: 'MALFORMED_RESPONSE' });
  });

  it('returns MALFORMED_RESPONSE when message content is missing', async () => {
    const body = JSON.stringify({ choices: [{ message: { role: 'assistant' } }] });
    vi.stubGlobal('fetch', vi.fn(() =>
      Promise.resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } }))
    ));
    const result = await callChatCompletion('https://api.example.com', 'key', 'model', 'creepy');
    expect(result).toMatchObject({ error: 'MALFORMED_RESPONSE' });
  });

  it('strips trailing slash from baseUrl', async () => {
    let capturedUrl = '';
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      capturedUrl = url;
      return makeOkFetchResponse('{}');
    }));
    await callChatCompletion('https://api.example.com/', 'key', 'model', 'creepy');
    expect(capturedUrl).toBe('https://api.example.com/chat/completions');
  });
});

// ─── Task 10.4: Response validation ──────────────────────────────────────────

describe('parseAndValidateContent', () => {
  it('returns MALFORMED_RESPONSE for non-JSON content', () => {
    const result = parseAndValidateContent('not json at all');
    expect(result).toMatchObject({ error: 'MALFORMED_RESPONSE' });
  });

  it('returns a failure ValidationResult for a JSON object with wrong types', () => {
    const result = parseAndValidateContent('{"lumaGainReduction": "wrong"}');
    expect('error' in result || ('success' in result && !result.success)).toBe(true);
  });

  it('returns a successful ValidationResult for a valid TapeParameters object', () => {
    const result = parseAndValidateContent(JSON.stringify(PRESET_MINT_CONDITION));
    expect('success' in result && result.success).toBe(true);
    if ('success' in result && result.success) {
      expect(result.data).toMatchObject({ lumaGainReduction: PRESET_MINT_CONDITION.lumaGainReduction });
    }
  });

  it('returns a failure ValidationResult for parameters with out-of-range values', () => {
    const invalid = { ...PRESET_MINT_CONDITION, lumaGainReduction: 999 };
    const result = parseAndValidateContent(JSON.stringify(invalid));
    expect('error' in result || ('success' in result && !result.success)).toBe(true);
  });
});
