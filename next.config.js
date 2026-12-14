/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['@node-rs/argon2'],
  async redirects() {
    return [
      { source: '/auth/login', destination: '/auth?view=login', permanent: false },
      { source: '/auth/register', destination: '/auth?view=register', permanent: false },
      { source: '/auth/forgot-password', destination: '/auth?view=forgot-password', permanent: false },
      { source: '/auth/reset-password', destination: '/auth?view=reset-password', permanent: false },
      { source: '/auth/staff-login', destination: '/auth?view=staff-login', permanent: false },
      { source: '/auth/verify-email', destination: '/auth?view=verify-email', permanent: false },
    ];
  },
};

module.exports = nextConfig;
