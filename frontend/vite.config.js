import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const demo = loadEnv(mode, process.cwd(), 'VITE_').VITE_DEMO_MODE === 'true'
  return {
  plugins: [react(), {
    name: 'demo-network-policy',
    transformIndexHtml() {
      return demo
        ? [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: "default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'" }, injectTo: 'head-prepend' }]
        : [{ tag: 'script', attrs: { src: 'https://checkout.razorpay.com/v1/checkout.js' }, injectTo: 'body' }]
    }
  }],
  server:{port:5173}
}})
