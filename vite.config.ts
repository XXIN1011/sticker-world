import { defineConfig } from 'vite'

export default defineConfig({ base: './', build: { copyPublicDir: false }, server: { watch: { ignored: ['**/.kit-stage-*/**'] } } })
