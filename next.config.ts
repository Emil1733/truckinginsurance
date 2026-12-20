import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Turbopack rooted in this app when a parent directory has another lockfile.
  turbopack: {
    root: __dirname,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
    serverActions: {
      // Doc photos on the thank-you step can each be up to 8MB, plus multipart
      // overhead, so the default 1MB action body limit is raised to fit two.
      bodySizeLimit: '25mb',
    },
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'truckcoverageexperts.com',
          },
        ],
        destination: 'https://www.truckcoverageexperts.com/:path*',
        permanent: true,
      },
      // Fix 404 Crawl Budget Leaks
      {
        source: '/route/:path*',
        destination: '/filings',
        permanent: true,
      },
      {
        source: '/broker/:slug(tql|ch-robinson|landstar)',
        destination: '/broker/:slug-approval',
        permanent: true,
      },
      {
        source: '/broker/amazon-relay',
        destination: '/amazon-relay-insurance',
        permanent: true,
      },
    ];
  },
  
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/hot-shot-insurance/:state',
          has: [{ type: 'header', key: 'accept', value: '.*application/json.*' }],
          destination: '/api/agentic/quote?niche=hot-shot&state=:state',
        },
        {
          source: '/box-truck-insurance/:state',
          has: [{ type: 'header', key: 'accept', value: '.*application/json.*' }],
          destination: '/api/agentic/quote?niche=box-truck&state=:state',
        },
        {
          source: '/amazon-relay-insurance/:state',
          has: [{ type: 'header', key: 'accept', value: '.*application/json.*' }],
          destination: '/api/agentic/quote?niche=amazon-relay&state=:state',
        },
        {
          source: '/commercial-truck-insurance/:state',
          has: [{ type: 'header', key: 'accept', value: '.*application/json.*' }],
          destination: '/api/agentic/quote?niche=commercial-truck&state=:state',
        },
        {
          source: '/uber-black-insurance/:state',
          has: [{ type: 'header', key: 'accept', value: '.*application/json.*' }],
          destination: '/api/agentic/quote?niche=uber-black&state=:state',
        }
      ]
    };
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
