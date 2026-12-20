/** @type {import('next').NextConfig} */
const exporting = process.env.NEXT_OUTPUT_EXPORT === "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(exporting ? { output: "export" } : {}),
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
