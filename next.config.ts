import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/*": ["./certificates/supabase-root-2021.crt"] },
};

export default nextConfig;
