const dev = process.env.NODE_ENV === 'development'
// Meta's script may load on three public pages, and only when measurement is switched on. See lib/meta.ts.
const meta = Boolean(process.env.META_PIXEL_ID)
const policy = (ads) => ({ key: 'Content-Security-Policy', value: [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}${ads ? ' https://connect.facebook.net' : ''}`, "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data:${ads ? ' https://www.facebook.com' : ''}`, "font-src 'self'", `connect-src 'self'${ads ? ' https://www.facebook.com https://connect.facebook.net' : ''}`, "media-src 'self' blob:", "object-src 'none'",
  "base-uri 'self'", `form-action 'self' https://checkout.stripe.com https://billing.stripe.com https://accounts.google.com https://appleid.apple.com ${process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://bfsgeruojmvzxnmqbkpd.supabase.co'}`, "frame-ancestors 'none'",
].join('; ') })
export default {
  poweredByHeader: false,
  devIndicators: false,
  outputFileTracingIncludes: { '/api/devices/[id]/instructions': ['./voice/clips.pcm'], '/api/devices/[id]/proof': ['./voice/clips.pcm'] },
  // The guide's old addresses.
  async redirects() { return ['reddit-x', 'social-sites'].map((s) => ({ source: '/guides/' + s, destination: '/guides/reddit', permanent: true })) },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        policy(false),
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }, ...(meta ? ['/', '/pricing', '/demo'].map((source) => ({ source, headers: [policy(true)] })) : [])]
  },
}
