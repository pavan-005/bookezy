import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '')
	const apiTarget = env.VITE_SERVER_URL || 'http://localhost:8001'

	return {
		plugins: [react()],
		server: {
			host: true,
			port: 5173,
			headers: {
				'Cross-Origin-Opener-Policy': 'unsafe-none',
				'Cross-Origin-Embedder-Policy': 'unsafe-none'
			},
			proxy: {
				'/auth': {
					target: apiTarget,
					changeOrigin: true,
					secure: false
				},
				'/api': {
					target: apiTarget,
					changeOrigin: true,
					secure: false
				},
				'/event': {
					target: apiTarget,
					changeOrigin: true,
					secure: false
				},
				'/create-checkout-session': {
					target: apiTarget,
					changeOrigin: true,
					secure: false
				},
				'/banner': {
					target: apiTarget,
					changeOrigin: true,
					secure: false
				}
			}
		},
		build: {
			outDir: 'dist',
			sourcemap: false,
			minify: 'esbuild'
		},
		preview: {
			port: 4173,
			host: true
		}
	}
})
