import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { checkPublicUrl } from './src/shared/publicUrl.ts';

// The pages connect to the game server named by VITE_GAME_SERVER (from .env.production
// or the host's settings), or to their own origin when it is empty. A production
// deploy on Vercel cannot run the game server itself, so it must name one.
function checkGameServer(mode: string): void {
  const value = loadEnv(mode, process.cwd(), 'VITE_').VITE_GAME_SERVER?.trim();
  if (value) {
    const check = checkPublicUrl(value, mode === 'production');
    if (!check.ok) throw new Error(`VITE_GAME_SERVER ${check.reason}`);
  } else if (process.env.VERCEL_ENV === 'production') {
    throw new Error(
      'VITE_GAME_SERVER is required for a production deploy on Vercel: the https address of the game server ' +
        '(the Node process from `npm start`). Set it in .env.production or in the Vercel project settings.',
    );
  }
}

export default defineConfig(({ mode }) => {
  checkGameServer(mode);
  return {
    plugins: [react()],
    server: {
      // Phones on the same network reach the dev server through the notebook's address.
      host: true,
      proxy: {
        '/ws': { target: 'ws://localhost:8787', ws: true },
      },
    },
    test: {
      include: ['server/**/*.test.ts', 'src/**/*.test.ts'],
      environment: 'node',
    },
  };
});
