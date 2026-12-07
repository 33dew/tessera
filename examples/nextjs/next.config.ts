import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: [
    "@tesseraui/core",
    "@tesseraui/react",
    "@tesseraui/tokens",
    "@tesseraui/tailwind",
  ],
};

export default config;
