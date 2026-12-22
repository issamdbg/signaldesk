/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@signaldesk/contracts'],
  ...(process.env.STANDALONE === 'true' ? { output: 'standalone' } : {})
};

export default nextConfig;

