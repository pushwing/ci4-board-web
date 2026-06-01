import type { NextConfig } from 'next'

const API_URL = process.env.API_URL ?? 'http://localhost:8080'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8080',
        pathname: '/uploads/**',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_URL}/api/:path*`,
      },
      {
        // CI4 public 폴더의 업로드 이미지를 Next.js에서 직접 서빙
        source: '/uploads/:path*',
        destination: `${API_URL}/uploads/:path*`,
      },
    ]
  },
}

export default nextConfig
