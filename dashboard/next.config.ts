import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["knex", "mysql2"],
};

export default nextConfig;
