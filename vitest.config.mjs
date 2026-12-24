import { defineConfig } from 'vitest/config'
export default defineConfig({
  resolve: { alias: { '@': import.meta.dirname, 'server-only': import.meta.dirname + '/tests/empty.js' } },
  test: {
    // Database tests switch settings that everyone shares, so files take turns.
    fileParallelism: false,
    projects: [
      { extends: true, test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      // Needs the local stack: npx supabase start
      { extends: true, test: { name: 'db', include: ['tests/db/**/*.test.ts'], testTimeout: 60000, globalSetup: 'tests/db/modes.setup.ts' } },
    ],
  },
})
