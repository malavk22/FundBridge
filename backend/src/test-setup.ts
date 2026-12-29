// Tests use the example env file so they work on any machine and in CI.
process.loadEnvFile(new URL('../../.env.example', import.meta.url));
