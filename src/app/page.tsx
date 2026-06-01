import Link from 'next/link'
import BannerZone from '@/components/cms/BannerZone'
import { getBoards } from '@/lib/api'
import type { Board } from '@/types'

export const revalidate = 60

export default async function HomePage() {
  let boards: Board[] = []
  try {
    const res = await getBoards()
    boards = res.data ?? []
  } catch {
    boards = []
  }

  return (
    <div className="space-y-8">
      {/* 메인 상단 배너 */}
      <BannerZone position="main_top" />

      {/* 게시판 목록 */}
      <section>
        <h2 className="text-lg font-semibold mb-4 text-gray-800">게시판</h2>
        {boards.length === 0 ? (
          <p className="text-gray-400 text-sm">게시판이 없습니다.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {boards.map((b) => (
              <Link
                key={b.idx}
                href={`/boards/${b.bbs_id}`}
                className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-blue-400 hover:shadow-sm transition-all"
              >
                <p className="font-medium text-gray-800">{b.bbs_name}</p>
                <p className="text-xs text-gray-400 mt-1">목록 {b.list_count}개</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 하단 배너 */}
      <BannerZone position="main_bottom" />
    </div>
  )
}
