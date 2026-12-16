import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Sunum ve ekran görüntülerinde sol alttaki geliştirme simgesi kenar menünün üstüne binmesin.
  devIndicators: false,
  partialPrefetching: true,
  // Eski "Rezervasyonum" sayfasının adresi, rezervasyon sorgulama sayfasına yönlendirilir.
  async redirects() {
    return [{ source: "/rezervasyonum", destination: "/rezervasyon-sorgula", permanent: false }];
  },
  experimental: {
    // Teslim / iade belgesindeki fotoğraflar tarayıcıda küçültülse de 1 MB varsayılanını aşabilir.
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
