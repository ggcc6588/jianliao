/** @type {import('next').NextConfig} */
const isGitHubPages = process.env.GITHUB_ACTIONS === "true";

const nextConfig = {
  output: "export",
  ...(isGitHubPages ? { basePath: "/jianliao" } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
