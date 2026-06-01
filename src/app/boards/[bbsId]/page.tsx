import Link from 'next/link'
import { notFound } from 'next/navigation'
import dayjs from 'dayjs'
import { getArticles } from '@/lib/api'
import { decodeHtml } from '@/lib/decodeHtml'
import type { Article } from '@/types'
import type { Metadata } from 'next'

interface Props {
  params: Promise<{ bbsId: string }>
  searchParams: Promise<{ page?: string; keyword?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { bbsId } = await params
  return { title: `게시판 — ${bbsId}` }
}

export default async function BoardPage({ params, searchParams }: Props) {
  const { bbsId } = await params
  const { page: pageStr, keyword } = await searchParams
  const page = Math.max(1, Number(pageStr ?? 1))

  let result
  try {
    result = await getArticles(bbsId, page, keyword ?? '')
  } catch {
    notFound()
  }

  const articles: Article[] = result.data ?? []
  const meta = result.meta

  return (
    <div className="space-y-4">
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
              {a.is_notice === 1 && (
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
      {meta && meta.last_page > 1 && (
        <div className="flex justify-center gap-1">
          {Array.from({ length: meta.last_page }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/boards/${bbsId}?page=${p}${keyword ? `&keyword=${keyword}` : ''}`}
              className={`px-3 py-1 text-sm rounded border ${
                p === meta.page
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-gray-300 text-gray-600 hover:border-blue-400'
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
