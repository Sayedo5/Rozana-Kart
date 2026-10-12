const nextConfig = {
  serverExternalPackages: ['pg'],
  outputFileTracingExcludes: {
    '*': [
      './.app-data/**',
      './.browser-evidence/**',
      './.env*',
      './tests/**',
      './docs/**',
      './scripts/**',
    ],
  },
  images: { remotePatterns: [] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
}
export default nextConfig
