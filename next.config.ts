import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Mode standalone memudahkan deploy ke VPS/Docker maupun Vercel
  output: 'standalone',
};

export default nextConfig;
