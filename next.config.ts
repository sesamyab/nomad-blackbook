import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    // Allow leaflet and other packages that reference window
    transpilePackages: ["react-leaflet", "@react-leaflet/core"],
    async rewrites() {
        return [
            {
                source: "/auth/:path*",
                destination: "https://api2.sesamy.dev/auth/:path*",
            },
            {
                source: "/api/:path*",
                destination: "https://api2.sesamy.com/api/:path*",
            },
        ];
    },
};

export default nextConfig;
