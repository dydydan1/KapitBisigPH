import argon2 from 'argon2';

// Approved parameters (benchmarked on the owner's PC). Do not change without approval.
export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 131072, // 128 MiB
  timeCost: 2,
  parallelism: 1
} as const;

// At most UV_THREADPOOL_SIZE (default 4) hashes run at once, so memory use stays bounded.
export const hashPassword = (password: string): Promise<string> => argon2.hash(password, ARGON2_OPTIONS);

export const verifyPassword = (hash: string, password: string): Promise<boolean> =>
  argon2.verify(hash, password);
