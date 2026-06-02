import Link from 'next/link'
import { notFound } from 'next/navigation'
import dayjs from 'dayjs'
import { getArticles, getBoard } from '@/lib/api'
import { decodeHtml } from '@/lib/decodeHtml'
import type { Article } from '@/types'
import type { Metadata } from 'next'

const PER_PAGE = 15

interface Props {
  params: Promise<{ bbsId: string }>
  searchParams: Promise<{ page?: string; keyword?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { bbsId } = await params
  try {
    const res = await getBoard(bbsId)
    return { title: decodeHtml(res.data?.bbs_name ?? bbsId) }
  } catch {
    return { title: bbsId }
  }
}

function Pagination({
  bbsId,
  current,
  last,
  keyword,
}: {
  bbsId: string
  current: number
  last: number
  keyword?: string
}) {
  if (last <= 1) return null

  const kw = keyword ? `&keyword=${encodeURIComponent(keyword)}` : ''
  const href = (p: number) => `/boards/${bbsId}?page=${p}${kw}`

  // 현재 페이지 주변 ±2 + 첫/마지막 페이지
  const pageSet = new Set<number>()
  pageSet.add(1)
  pageSet.add(last)
  for (let i = Math.max(1, current - 2); i <= Math.min(last, current + 2); i++) pageSet.add(i)
  const pages = [...pageSet].sort((a, b) => a - b)

  return (
    <div className="flex justify-center items-center gap-1 mt-2">
      {/* 이전 */}
      {current > 1 ? (
        <Link href={href(current - 1)} className="px-2 py-1 text-sm text-gray-500 hover:text-blue-600">
          ‹
        </Link>
      ) : (
        <span className="px-2 py-1 text-sm text-gray-200">‹</span>
      )}

      {pages.map((p, i) => (
        <>
          {/* 생략 표시 */}
          {i > 0 && pages[i] - pages[i - 1] > 1 && (
            <span key={`dot-${p}`} className="px-1 text-sm text-gray-300">…</span>
          )}
          <Link
            key={p}
            href={href(p)}
            className={`min-w-[32px] text-center px-2 py-1 text-sm rounded border ${
              p === current
                ? 'bg-blue-600 text-white border-blue-600 font-medium'
                : 'border-gray-300 text-gray-600 hover:border-blue-400'
            }`}
          >
            {p}
          </Link>
        </>
      ))}

      {/* 다음 */}
      {current < last ? (
        <Link href={href(current + 1)} className="px-2 py-1 text-sm text-gray-500 hover:text-blue-600">
          ›
        </Link>
      ) : (
        <span className="px-2 py-1 text-sm text-gray-200">›</span>
      )}
    </div>
  )
}

export default async function BoardPage({ params, searchParams }: Props) {
  const { bbsId } = await params
  const { page: pageStr, keyword } = await searchParams
  const page = Math.max(1, Number(pageStr ?? 1))

  let result
  let bbsName = bbsId
  try {
    const [articlesRes, boardRes] = await Promise.allSettled([
      getArticles(bbsId, page, keyword ?? '', PER_PAGE),
      getBoard(bbsId),
    ])
    if (articlesRes.status === 'rejected') notFound()
    result  = articlesRes.value
    if (boardRes.status === 'fulfilled') bbsName = boardRes.value.data?.bbs_name ?? bbsId
  } catch {
    notFound()
  }

  const articles: Article[] = result.data ?? []
  const meta = result.meta

  return (
    <div className="space-y-4">
      {/* 게시판명 */}
      <h1 className="text-base font-bold text-gray-800">{decodeHtml(bbsName)}</h1>

      {/* 검색 + 글쓰기 */}
      <div className="flex gap-2">
        <form className="flex flex-1 gap-2" method="get">
          <input
            name="keyword"
            defaultValue={keyword}
            placeholder="제목 검색"
            className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-blue-400"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-gray-100 text-gray-700 text-sm rounded hover:bg-gray-200"
          >
            검색
          </button>
        </form>
        <Link
          href={`/boards/${bbsId}/write`}
          className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 shrink-0"
        >
          글쓰기
        </Link>
      </div>

      {/* 글 목록 */}
      <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
        {articles.length === 0 ? (
          <p className="p-8 text-center text-gray-400 text-sm">게시글이 없습니다.</p>
        ) : (
          articles.map((a) => (
            <div key={a.idx} className="flex items-center gap-3 px-4 py-3">
              {Number(a.is_notice) === 1 && (
                <span className="text-xs font-semibold text-orange-500 shrink-0">공지</span>
              )}
              <Link
                href={`/boards/${bbsId}/${a.idx}`}
                className="flex-1 text-sm text-gray-800 hover:text-blue-600 truncate"
              >
                {decodeHtml(a.title)}
                {a.comment_count > 0 && (
                  <span className="ml-1.5 text-xs text-blue-400">[{a.comment_count}]</span>
                )}
              </Link>
              <span className="text-xs text-gray-400 shrink-0">{decodeHtml(a.nickname)}</span>
              <span className="text-xs text-gray-300 shrink-0">
                {dayjs.unix(a.timestamp_insert).format('MM-DD')}
              </span>
              <span className="text-xs text-gray-300 shrink-0 w-10 text-right">{a.hit_count}</span>
            </div>
          ))
        )}
      </div>

      {/* 페이지네이션 */}
      <Pagination bbsId={bbsId} current={page} last={meta?.last_page ?? 1} keyword={keyword} />
    </div>
  )
}
