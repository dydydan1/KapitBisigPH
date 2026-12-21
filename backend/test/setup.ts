import { loadEnvFile } from '../src/config/loadEnvFile';

// Reads the local, untracked backend/.env so TEST_DATABASE_URL can be found.
// Variables already set in the real environment (such as NODE_ENV=test) are kept.
loadEnvFile('.env');
