/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: false,
  experimental: {
    proxyTimeout: 120000,
  },
  async rewrites() {
    return [
      {
        source: '/vector-api/:path*',
        destination: 'http://api:3001/:path*',
      },
      {
        source: '/data/:path*',
        destination: 'http://tileserver:80/data/:path*',
      },
      {
        source: '/help',
        destination: 'http://help:80/',
      },
      {
        source: '/help/:path*',
        destination: 'http://help:80/:path*',
      },
    ];
  },
};

module.exports = nextConfig;