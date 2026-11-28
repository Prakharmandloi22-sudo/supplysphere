/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  async rewrites() {
    return [
      {
        source: '/api/backend/:path*',
        destination: 'http://localhost:5000/api/v1/:path*'
      },
      {
        source: '/api/planning/:path*',
        destination: 'http://localhost:8000/api/v1/planning/:path*'
      }
    ];
  }
};

module.exports = nextConfig;
