const dev = process.env.NODE_ENV === 'development'
export default {
  poweredByHeader: false,
  devIndicators: false,
  outputFileTracingIncludes: { '/api/devices/[id]/instructions': ['./voice/clips.pcm'], '/api/devices/[id]/proof': ['./voice/clips.pcm'] },
  // The guide's old address. Same guide, new name.
  async redirects() { return [{ source: '/guides/reddit-x', destination: '/guides/social-sites', permanent: true }] },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: [
          "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "media-src 'self' blob:", "object-src 'none'",
          "base-uri 'self'", "form-action 'self' https://checkout.stripe.com https://billing.stripe.com", "frame-ancestors 'none'",
        ].join('; ') },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }]
  },
}
