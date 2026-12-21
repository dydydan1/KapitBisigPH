// Makes user text safe to use inside LIKE ? ESCAPE '!'.
// The escape character is '!', not a backslash, so the result does not depend on
// the server's backslash handling (SQL mode). '%' and '_' then match literally.
export const LIKE_ESCAPE_CHARACTER = '!';

export function escapeLike(text: string): string {
  return text.replace(/[!%_]/g, (character) => `${LIKE_ESCAPE_CHARACTER}${character}`);
}
