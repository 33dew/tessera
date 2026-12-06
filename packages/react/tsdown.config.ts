import { defineConfig, type UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  platform: "neutral",
  dts: true,
  copy: [
    { from: "src/styles.css", to: "dist" },
    { from: "src/styles", to: "dist" },
  ],
});

export default config;
