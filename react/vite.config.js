import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: `npm run dev` (http://localhost:5173/lipat/admin/), /api is proxied to Laravel.
// Build: output goes to Laravel's public/lipat/admin, served at /lipat/admin.
export default defineConfig({
    base: '/lipat/admin/',
    plugins: [react()],
    server: {
        proxy: {
            // /lipat/api/... -> Laravel's /api/...
            '/lipat/api': {
                target: process.env.API_PROXY || 'http://localhost:8000',
                rewrite: (path) => path.replace(/^\/lipat/, ''),
            },
        },
    },
    build: {
        outDir: '../../../public/lipat/admin',
        emptyOutDir: true,
    },
});
