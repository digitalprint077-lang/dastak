/** @type {import('next').NextConfig} */
const exporting = process.env.NEXT_OUTPUT_EXPORT === "1";

// Cloudflare still provides the staff password as VITE_ADMIN_PASSWORD from the Vite build.
const adminPassword = (
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD ||
  process.env.VITE_ADMIN_PASSWORD ||
  ""
).trim();

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(exporting ? { output: "export" } : {}),
  ...(adminPassword ? { env: { NEXT_PUBLIC_ADMIN_PASSWORD: adminPassword } } : {}),
  images: { unoptimized: true },
  trailingSlash: false,
  outputFileTracingRoot: process.cwd(),
};

if (!exporting) {
  nextConfig.rewrites = async () => {
    const apiOrigin = process.env.DASTAK_API_ORIGIN || "http://127.0.0.1:5180";
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }];
  };
}

export default nextConfig;
