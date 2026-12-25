import type { NextConfig } from "next";
import { aiName } from "./src/lib/aiName";

const nextConfig: NextConfig = {
  // Read when building, so a change of AI service needs a new deployment.
  env: { AI_NAME: aiName(process.env.AI_BASE_URL) },
};

export default nextConfig;
