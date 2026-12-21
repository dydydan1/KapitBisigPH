import { describe, expect, it } from 'vitest';
import { escapeLike } from '../src/models/likeEscape';

describe('escapeLike', () => {
  it('escapes % and _ so they match literally', () => {
    expect(escapeLike('50%')).toBe('50!%');
    expect(escapeLike('a_b')).toBe('a!_b');
  });

  it('escapes the escape character itself', () => {
    expect(escapeLike('hello!')).toBe('hello!!');
    expect(escapeLike('!%')).toBe('!!!%');
  });

  it('leaves quotes, backslashes and ordinary text alone, because values are bound', () => {
    expect(escapeLike("it's a \\ test")).toBe("it's a \\ test");
  });
});
