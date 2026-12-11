import type { NextConfig } from "next";

const isPreview = process.env.VERCEL_ENV === "preview";
const apiOrigin = isPreview ? process.env.ASSETFLOW_PREVIEW_API_ORIGIN : process.env.API_ORIGIN;
if (isPreview) {
  if (!apiOrigin) throw new Error("Preview requires an isolated ASSETFLOW_PREVIEW_API_ORIGIN.");
  const previewUrl = new URL(apiOrigin);
  if (previewUrl.protocol !== "https:" || previewUrl.hostname === "assetflow-api-glzs.onrender.com"
    || (process.env.API_ORIGIN && previewUrl.origin === new URL(process.env.API_ORIGIN).origin)) {
    throw new Error("Preview API must use HTTPS and be separate from production.");
  }
}

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        // 프레임·임베드·base URL을 제한한다. 스크립트 nonce CSP까지 적용한 것은 아니다.
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
      ],
    }];
  },
  async rewrites() {
    // 브라우저는 같은 출처의 /api를 호출하고 Next 서버가 BE로 전달한다.
    // 브라우저의 쿠키·CSRF 경계를 유지한다. API_ORIGIN은 서버 전용이며 빌드 시 지정한다.
    return [{ source: "/api/:path*", destination: `${apiOrigin ?? "http://localhost:8080"}/api/:path*` }];
  },
};

export default nextConfig;
