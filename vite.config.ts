import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import devtools from 'solid-devtools/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [devtools(), solidPlugin(),

  {
    name: 'serve-worker',
    configureServer(server) {
      server.middlewares.use('/worker.js', async (req, res, next) => {
        try {
          const result = await server.transformRequest('/src/worker.ts');

          if (!result) {
            return next();
          }

          res.setHeader('Content-Type', 'application/javascript');
          res.end(result.code);
        } catch (error) {
          next(error);
        }
      });
    },
  },

    ,],
  server: {
    port: 3000,
  },
  resolve: {
    dedupe: [
      "@material/web",
      "lit"
    ]
  },
  build: {
    target: 'esnext',
  },
});
