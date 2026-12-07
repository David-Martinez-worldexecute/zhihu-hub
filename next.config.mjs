/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 知乎头像域名，用 next/image 时需放行
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "pic1.zhimg.com" },
      { protocol: "https", hostname: "pic2.zhimg.com" },
      { protocol: "https", hostname: "pic3.zhimg.com" },
      { protocol: "https", hostname: "pic4.zhimg.com" },
      { protocol: "https", hostname: "picx.zhimg.com" },
    ],
  },
};

export default nextConfig;
