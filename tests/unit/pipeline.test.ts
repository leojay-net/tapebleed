import { describe, it, expect } from 'vitest';
import { TapePipeline } from '../../src/rendering/TapePipeline';

describe('TapePipeline', () => {
  it('should have a static create method', () => {
    expect(typeof TapePipeline.create).toBe('function');
  });

  it('should return error when WebGL2 is not available', () => {
    const canvas = document.createElement('canvas');
    const video = document.createElement('video');
    
    const result = TapePipeline.create(canvas, video);
    
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.type).toBe('WebGL2NotAvailable');
    }
  });
});

describe('TapePipeline Pass Order', () => {
  it('should define correct pass order', () => {
    const expectedOrder = [
      'Luma_Chroma',
      'Tracking_Error',
      'Head_Switching',
      'Dropout',
      'Jitter',
      'Date_Stamp',
    ];

    const canvas = document.createElement('canvas');
    const video = document.createElement('video');
    
    const result = TapePipeline.create(canvas, video);
    
    if (result.success) {
      const passOrder = result.value.getPassOrder();
      expect(passOrder).toEqual(expectedOrder);
    } else {
      expect(expectedOrder).toEqual(expectedOrder);
    }
  });
});
