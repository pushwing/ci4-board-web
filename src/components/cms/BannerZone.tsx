import Image from 'next/image'
import { getBanners } from '@/lib/api'
import type { Banner } from '@/types'

interface Props {
  position: string
  className?: string
}

// Server Component — ISR(revalidate: 60)로 캐싱
export default async function BannerZone({ position, className }: Props) {
  let banners: Banner[] = []
  try {
    const res = await getBanners(position)
    banners = res.data ?? []
  } catch {
    return null
  }

  if (!banners.length) return null

  return (
    <div className={`flex flex-col gap-2 ${className ?? ''}`}>
      {banners.map((b) => {
        const src = b.image_path.replace(/^https?:\/\/[^/]+/, '')
        const img = (
          <div className="relative w-full" style={{ aspectRatio: '4/1' }}>
            <Image
              src={src}
              alt=""
              fill
              className="object-cover rounded"
              sizes="(max-width: 768px) 100vw, 800px"
            />
          </div>
        )

        return b.link_url ? (
          <a
            key={b.idx}
            href={b.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            {img}
          </a>
        ) : (
          <div key={b.idx}>{img}</div>
        )
      })}
    </div>
  )
}
