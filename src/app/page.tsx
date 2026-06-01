import Link from 'next/link'
import dayjs from 'dayjs'
import BannerZone from '@/components/cms/BannerZone'
import { getBoards, getArticles } from '@/lib/api'
import { decodeHtml } from '@/lib/decodeHtml'
import type { Board, Article } from '@/types'

export const revalidate = 30

interface BoardWithArticles {
  board: Board
  articles: Article[]
}

// 게시판별 최신 10개 기사를 병렬 fetch
async function fetchBoardsWithArticles(): Promise<BoardWithArticles[]> {
  let boards: Board[] = []
  try {
    const res = await getBoards()
    boards = res.data ?? []
  } catch {
    return []
  }

  const results = await Promise.allSettled(
    boards.map((board) => getArticles(board.bbs_id, 1, '', 10))
  )

  return boards.map((board, i) => ({
    board,
    articles:
      results[i].status === 'fulfilled' ? (results[i].value.data ?? []) : [],
  }))
}

// 게시판 섹션 컴포넌트
function BoardSection({ board, articles }: BoardWithArticles) {
  return (
    <section className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* 헤더 */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
        <Link
          href={`/boards/${board.bbs_id}`}
          className="font-semibold text-sm text-gray-800 hover:text-blue-600 transition-colors"
        >
          {decodeHtml(board.bbs_name)}
        </Link>
        <Link
          href={`/boards/${board.bbs_id}`}
          className="text-xs text-gray-400 hover:text-blue-500 transition-colors"
        >
          더보기 →
        </Link>
      </div>

      {/* 게시글 목록 */}
      {articles.length === 0 ? (
        <p className="px-4 py-6 text-xs text-gray-300 text-center">게시글이 없습니다.</p>
      ) : (
        <ul className="divide-y divide-gray-50">
          {articles.map((a) => (
            <li key={a.idx} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 transition-colors">
              {a.is_notice === 1 && (
                <span className="text-[10px] font-bold text-orange-400 shrink-0 leading-none">공지</span>
              )}
              <Link
                href={`/boards/${board.bbs_id}/${a.idx}`}
                className="flex-1 text-xs text-gray-700 hover:text-blue-600 truncate"
              >
                {decodeHtml(a.title)}
                {a.comment_count > 0 && (
                  <span className="ml-1 text-blue-400">[{a.comment_count}]</span>
                )}
              </Link>
              <span className="text-[11px] text-gray-400 shrink-0 hidden sm:block w-14 text-right truncate">
                {a.nickname}
              </span>
              <span className="text-[11px] text-gray-300 shrink-0 w-12 text-right">
                {dayjs.unix(a.timestamp_insert).format('MM.DD')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default async function HomePage() {
  const [boardsWithArticles] = await Promise.all([fetchBoardsWithArticles()])

  return (
    <div className="space-y-6">
      {/* 메인 상단 배너 */}
      <BannerZone position="main_top" />

      {/* 게시판별 최신 글 */}
      {boardsWithArticles.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {boardsWithArticles.map(({ board, articles }) => (
            <BoardSection key={board.idx} board={board} articles={articles} />
          ))}
        </div>
      )}

      {/* 하단 배너 */}
      <BannerZone position="main_bottom" />
    </div>
  )
}
