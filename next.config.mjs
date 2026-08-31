/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Phase 1 product imagery is locally generated SVG (scripts/gen-placeholders.mjs).
    // Next refuses to serve SVG through next/image unless this is opted into; the
    // CSP below keeps them inert in case a hosted image is ever swapped in.
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Phase 2: add the Cloudinary / S3 host here once real photography lands.
    remotePatterns: [],
  },
}

export default nextConfig
