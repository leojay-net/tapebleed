import { describe, it, expect } from 'vitest';
import {
  TapeParametersSchema,
  validateParameters,
} from '@/core/validation';
import {
  PRESET_MINT_CONDITION,
  PRESET_WELL_LOVED,
  PRESET_CURSED_TAPE,
} from '@/core/parameters';

describe('TapeParametersSchema', () => {
  it('should be a valid zod schema', () => {
    expect(TapeParametersSchema).toBeDefined();
    expect(typeof TapeParametersSchema.parse).toBe('function');
    expect(typeof TapeParametersSchema.safeParse).toBe('function');
  });

  it('should validate a valid TapeParameters object', () => {
    const result = TapeParametersSchema.safeParse(PRESET_MINT_CONDITION);
    expect(result.success).toBe(true);
  });

  it('should reject an object with missing fields', () => {
    const invalid = { lumaGainReduction: 0.5 };
    const result = TapeParametersSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject an object with out-of-range values', () => {
    const invalid = {
      ...PRESET_MINT_CONDITION,
      lumaGainReduction: 2.0, // Max is 1.0
    };
    const result = TapeParametersSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject an object with wrong types', () => {
    const invalid = {
      ...PRESET_MINT_CONDITION,
      dateStampEnabled: 'true', // Should be boolean
    };
    const result = TapeParametersSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});

describe('validateParameters', () => {
  it('should have correct function signature', () => {
    expect(typeof validateParameters).toBe('function');
    expect(validateParameters.length).toBe(1);
  });

  it('should return success for valid parameters', () => {
    const result = validateParameters(PRESET_MINT_CONDITION);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(PRESET_MINT_CONDITION);
    }
  });

  it('should return failure for invalid parameters', () => {
    const invalid = { lumaGainReduction: 0.5 };
    const result = validateParameters(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toBeDefined();
      expect(Array.isArray(result.errors)).toBe(true);
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it('should return typed errors on validation failure', () => {
    const invalid = {
      ...PRESET_MINT_CONDITION,
      lumaGainReduction: 999, // Out of range
    };
    const result = validateParameters(invalid);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.length).toBeGreaterThan(0);
      const firstError = result.errors[0];
      if (firstError) {
        expect(firstError).toHaveProperty('path');
        expect(firstError).toHaveProperty('message');
        expect(Array.isArray(firstError.path)).toBe(true);
        expect(typeof firstError.message).toBe('string');
      }
    }
  });

  it('should validate all three presets successfully', () => {
    const mintResult = validateParameters(PRESET_MINT_CONDITION);
    const wellLovedResult = validateParameters(PRESET_WELL_LOVED);
    const cursedResult = validateParameters(PRESET_CURSED_TAPE);

    expect(mintResult.success).toBe(true);
    expect(wellLovedResult.success).toBe(true);
    expect(cursedResult.success).toBe(true);
  });
});
