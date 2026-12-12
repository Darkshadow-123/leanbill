/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep server-only SDKs out of the client bundle (no secrets in the browser).
  serverExternalPackages: ["@google/genai"],
  poweredByHeader: false,
};
export default nextConfig;
