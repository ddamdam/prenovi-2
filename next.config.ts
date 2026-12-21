import type { NextConfig } from "next";
const config: NextConfig = {
  distDir: process.env.PRENOVI_PREVIEW ? ".preview" : ".next",
  devIndicators: false,
  trailingSlash: true,
  images: {
    qualities: [75, 88],
    deviceSizes: [390, 640, 828, 1080, 1440, 1920, 2400],
  },
};
export default config;
