/** @type {import('next').NextConfig} */
const productionBackend = "https://system.courseenglish.com";

const backendOrigin =
  process.env.BACKEND_ORIGIN?.replace(/\/$/, "") ||
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ||
  (process.env.VERCEL === "1" ? productionBackend : "http://127.0.0.1:8000");

const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "http", hostname: "127.0.0.1", port: "8000" },
      { protocol: "http", hostname: "localhost", port: "8000" },
      { protocol: "https", hostname: "system.courseenglish.com" },
      { protocol: "https", hostname: "www.courseenglish.com" },
      { protocol: "https", hostname: "courseenglish.com" },
    ],
    dangerouslyAllowSVG: true,
    localPatterns: [{ pathname: "/assets/**" }],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
      {
        source: "/storage/:path*",
        destination: `${backendOrigin}/storage/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/student/wishlist",
        destination: "/wishlist",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
