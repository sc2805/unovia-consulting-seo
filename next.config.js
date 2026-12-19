/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Remote hosts used by the daily-brief feed (Economic Times CDN).
    remotePatterns: [
      { protocol: "https", hostname: "img.etimg.com" },
    ],
  },
};

module.exports = nextConfig;
