import type { NextConfig } from "next";

const config: NextConfig = {
  // Six photos of up to 5 MB each, plus the rest of the form.
  experimental: { serverActions: { bodySizeLimit: "32mb" } },
};

export default config;
