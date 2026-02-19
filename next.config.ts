import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    // Allow leaflet and other packages that reference window
    transpilePackages: ["react-leaflet", "@react-leaflet/core"],
};

export default nextConfig;
