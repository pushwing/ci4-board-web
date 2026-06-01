import Link from 'next/link'
import BannerZone from '@/components/cms/BannerZone'
import { getBoards, getArticles } from '@/lib/api'
import { decodeHtml } from '@/lib/decodeHtml'
import type { Board, Article } from '@/types'

export const revalidate = 30

const BOARD_PRIORITY = ['notice', 'qna', 'news', 'free']

// 한국 시간(KST, UTC+9) 기준 오늘 날짜 시작 unix timestamp
const KST_OFFSET = 9 * 60 * 60
const todayStartKST = Math.floor((Math.floor(Date.now() / 1000) + KST_OFFSET) / 86400) * 86400 - KST_OFFSET

function isToday(ts: number): boolean {
  return ts >= todayStartKST
}

interface BoardWithArticles {
  board: Board
  articles: Article[]
}

function sortBoards(items: BoardWithArticles[]): BoardWithArticles[] {
  return [...items].sort((a, b) => {
    const ai = BOARD_PRIORITY.indexOf(a.board.bbs_id)
    const bi = BOARD_PRIORITY.indexOf(b.board.bbs_id)
    if (ai !== -1 && bi !== -1) return ai - bi
    if (ai !== -1) return -1
    if (bi !== -1) return 1
    return 0
  })
}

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
    articles: results[i].status === 'fulfilled' ? (results[i].value.data ?? []) : [],
  }))
}

function BoardSection({ board, articles }: BoardWithArticles) {
  return (
    <section className="bg-white rounded-lg border border-gray-200 overflow-hidden">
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

      {articles.length === 0 ? (
        <p className="px-4 py-6 text-xs text-gray-300 text-center">게시글이 없습니다.</p>
      ) : (
        <ul className="divide-y divide-gray-50">
          {articles.map((a) => (
            <li key={a.idx} className="flex items-center gap-1.5 px-4 py-2 hover:bg-gray-50 transition-colors">
              {Number(a.is_notice) === 1 && (
                <span className="text-[10px] font-bold text-orange-400 shrink-0">공지</span>
              )}
              {isToday(a.timestamp_insert) && Number(a.is_notice) !== 1 && (
                <span className="text-[10px] font-bold text-blue-500 shrink-0">N</span>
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
              <span className="text-[11px] text-gray-400 shrink-0 w-14 text-right truncate">
                {decodeHtml(a.nickname)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default async function HomePage() {
  const boardsWithArticles = sortBoards(await fetchBoardsWithArticles())

  return (
    <div className="space-y-6">
      <BannerZone position="main_top" />

      {boardsWithArticles.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {boardsWithArticles.map(({ board, articles }) => (
            <BoardSection key={board.idx} board={board} articles={articles} />
          ))}
        </div>
      )}

      <BannerZone position="main_bottom" />
    </div>
  )
}
