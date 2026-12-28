import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ijj-teste-bucket-novo-vel.s3.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "veli-production-data-media-635867291691-us-east-1.s3.amazonaws.com",
        pathname: "/language_icons/**",
      },
      {
        protocol: "https",
        hostname: "veli-production-data-media-635867291691-us-east-1.s3.amazonaws.com",
        pathname: "/profile_pics/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "randomuser.me",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
      {
        protocol: "https",
        hostname: "user-images.githubusercontent.com",
      },
    ],
  },
};

export default nextConfig;
