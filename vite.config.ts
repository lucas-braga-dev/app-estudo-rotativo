import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { accountConfig } from './src/auth/config.ts';

const contentSecurityPolicy = (authOrigin?: string) => [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  authOrigin ? `connect-src 'self' ${authOrigin}` : "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: 'production-content-security-policy',
      apply: 'build',
      transformIndexHtml(html) {
        const accounts = accountConfig(loadEnv(mode, process.cwd(), 'VITE_'));
        return html.replace(
          '<meta name="theme-color"',
          `<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(accounts?.origin)}" />\n    <meta name="theme-color"`,
        );
      },
    },
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: {
        id: '/',
        name: 'Estudo Rotativo',
        short_name: 'Estudo Rotativo',
        description: 'Organize seus estudos e retome o ponto de parada, mesmo sem internet.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#fafbf8',
        theme_color: '#165944',
        icons: [
          {
            src: '/Estudo%20Rotativo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
      },
    }),
  ],
}));
