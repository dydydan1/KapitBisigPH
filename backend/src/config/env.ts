// Reads and validates environment variables once, at startup.
// Database settings are deliberately not read here: the database environment
// is not yet verified or approved.

export type NodeEnv = 'development' | 'test' | 'production';

export interface AppConfig {
  nodeEnv: NodeEnv;
  port: number;
}

const VALID_NODE_ENVS: readonly NodeEnv[] = ['development', 'test', 'production'];

function parseNodeEnv(value: string | undefined): NodeEnv {
  if (value === undefined || value === '') {
    return 'development';
  }
  if ((VALID_NODE_ENVS as readonly string[]).includes(value)) {
    return value as NodeEnv;
  }
  throw new Error(`NODE_ENV must be one of ${VALID_NODE_ENVS.join(', ')}. Received "${value}".`);
}

function parsePort(value: string | undefined): number {
  if (value === undefined || value === '') {
    return 4000;
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be an integer between 1 and 65535. Received "${value}".`);
  }
  return port;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    nodeEnv: parseNodeEnv(env.NODE_ENV),
    port: parsePort(env.PORT)
  };
}
