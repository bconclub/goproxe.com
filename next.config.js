/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Two dev servers (parallel Claude sessions) sharing one .next dir corrupt
  // each other's webpack chunks. Opt a second server into its own dist dir:
  //   NEXT_DIST_DIR=.next-alt npx next dev -p 3003
  distDir: process.env.NEXT_DIST_DIR || '.next',

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'player.vimeo.com',
      },
      {
        protocol: 'https',
        hostname: 'i.vimeocdn.com',
      },
    ],
  },

  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    config.module.rules.push({
      test: /\.(glsl|vs|fs|vert|frag)$/,
      type: 'asset/source',
    });
    return config;
  },

  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },

  async headers() {
    return [
      {
        // Clarity session replays rebuild the page inside an iframe on
        // clarity.microsoft.com and re-fetch our assets cross-origin. Fonts
        // (and canvas-read images) are CORS-enforced by browsers, so without
        // this header every replay falls back to serif system fonts even when
        // the CSS loads. Static assets only; no credentials involved.
        source: '/_next/static/:path*',
        headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
      },
      {
        // Same reason: photos and brand assets under /public used by the
        // pages (unsplash/, industries/, proxe/).
        source: '/:dir(unsplash|industries|proxe)/:path*',
        headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
      },
    ];
  },

  async redirects() {
    return [
      // Said aloud it is easy to spell wrong; the page is /what-is-proxe.
      { source: '/what-is-proxie', destination: '/what-is-proxe', permanent: true },
      { source: '/what-is-proxy', destination: '/what-is-proxe', permanent: true },
      // Short deck links for WhatsApp (Z, 24 Oct 2026: the UTM tail made the
      // message too long). /w/<tag> is the copied link, /p and /c the 4h ping
      // and the closing nudge; the tracking params ride on the redirect.
      { source: '/w/:tag/p', destination: '/what-is-proxe?for=:tag&utm_source=whatsapp&utm_medium=reactivate&utm_content=ping', permanent: false },
      { source: '/w/:tag/c', destination: '/what-is-proxe?for=:tag&utm_source=whatsapp&utm_medium=reactivate&utm_content=closing', permanent: false },
      { source: '/w/:tag', destination: '/what-is-proxe?for=:tag', permanent: false },
      // /onboarding is the sign-up page we send people (was /trial until 16 Dec 2026, Z).
      // Old /trial links keep working. The in-app setup flow is linked directly as
      // proxe.goproxe.com/onboarding wherever the site needs it.
      { source: '/trial', destination: '/onboarding', permanent: false },
      // One sign-up page for every country (Z, 2 Jan 2027). Links already shared keep working.
      { source: '/onboarding/international', destination: '/onboarding', permanent: false },
      { source: '/dashboard', destination: '/dashboard-tour', permanent: false },
      {
        source: '/industries/ecommerce',
        destination: '/industries/d2c',
        permanent: true,
      },
      {
        source: '/industries/fitness',
        destination: '/industries/wellness',
        permanent: true,
      },
      {
        source: '/industries/pro',
        destination: '/industries/professional-services',
        permanent: true,
      },
      {
        source: '/industries/home',
        destination: '/industries/home-services',
        permanent: true,
      },
      {
        source: '/proxe',
        destination: '/',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
