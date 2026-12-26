import { describe, expect, it } from 'vitest';
import { centreSquare, pickedPhotoProblem } from './photo';

describe('profile photo', () => {
  it('crops the middle square', () => {
    expect(centreSquare(400, 300)).toEqual({ x: 50, y: 0, side: 300 });
    expect(centreSquare(300, 500)).toEqual({ x: 0, y: 100, side: 300 });
  });

  it('refuses other file types and very large files', () => {
    expect(pickedPhotoProblem({ type: 'image/png', size: 1000 })).toBeUndefined();
    expect(pickedPhotoProblem({ type: 'image/svg+xml', size: 1000 })).toContain('JPEG');
    expect(pickedPhotoProblem({ type: 'image/jpeg', size: 6 * 1024 * 1024 })).toContain('5 MB');
  });
});
