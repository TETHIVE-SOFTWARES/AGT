/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,

  // Lets a test build run beside `npm run dev` without sharing its cache.
  distDir: process.env.NEXT_DIST_DIR || ".next",

  // Node-only packages used by the API routes; keep them out of the bundle.
  experimental: { serverComponentsExternalPackages: ["pg", "nodemailer"] },

  images: {
    // Every asset in /public is already pre-sized and encoded to WebP by the
    // asset pipeline, so Next's on-demand optimiser has nothing left to do —
    // and on a cold cache it was queueing ~50 resize jobs on first load, which
    // is exactly why images arrived late. Serving them straight from /public
    // makes them appear immediately.
    unoptimized: true,
  },
};
export default nextConfig;
