/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production'

const rawApiBase =
  process.env.NEXT_PUBLIC_API_BASE ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://127.0.0.1:8000'

let apiOrigin = 'http://127.0.0.1:8000'
try {
  apiOrigin = new URL(rawApiBase).origin
} catch {
  // fall back to default local backend origin
}

const connectSources = Array.from(
  new Set([
    "'self'",
    apiOrigin,
    'http://127.0.0.1:8000',
    'http://localhost:8000',
    ...(isProd ? [] : ['ws://localhost:3000', 'ws://127.0.0.1:3000']),
  ]),
).join(' ')

const scriptSources = isProd
  ? "'self' 'unsafe-inline'"
  : "'self' 'unsafe-inline' 'unsafe-eval'"

const cspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self' https://fonts.gstatic.com data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src ${scriptSources}`,
  `connect-src ${connectSources}`,
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: cspDirectives },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(isProd
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000' }]
    : []),
]

const nextConfig = {
  images: { unoptimized: true },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
