import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['mysql2'],
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
  // Cloudflare Workers Builds sets WORKERS_CI; see UploadedImage.
  env: { WORKERS_BUILD: process.env.WORKERS_CI ? '1' : '' },
  images: {
    qualities: [75, 90],
    // Keep resized images for a day instead of re-encoding them every minute.
    minimumCacheTTL: 86_400,
  },
  async headers() {
    return [
      {
        // Images in /public: reuse for a day, then refresh in the background.
        source: '/:file([^/]+\\.(?:png|jpe?g|webp|svg))',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
    ];
  },
};

export default nextConfig;
