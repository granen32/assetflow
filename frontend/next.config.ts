import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    // 브라우저는 같은 출처의 /api를 호출하고 Next 개발 서버가 BE로 전달한다.
    // 브라우저의 쿠키·CSRF 경계를 유지한다. API_ORIGIN은 서버 전용이며 빌드 시 지정한다.
    return [{ source: "/api/:path*", destination: `${process.env.API_ORIGIN ?? "http://localhost:8080"}/api/:path*` }];
  },
};

export default nextConfig;
