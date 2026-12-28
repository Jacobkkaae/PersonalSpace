import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const { API_PORT } = loadEnv(mode, root, 'API_PORT');

  return {
    server: {
      proxy: {
        '^/api/': {
          target: `http://127.0.0.1:${API_PORT || '3000'}`,
          rewrite: (path) => path.slice('/api'.length),
        },
      },
    },
  };
});
