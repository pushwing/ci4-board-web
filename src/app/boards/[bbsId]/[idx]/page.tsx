import Link from 'next/link'
import { notFound } from 'next/navigation'
import dayjs from 'dayjs'
import { getArticle } from '@/lib/api'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import ArticleActions from '@/components/board/ArticleActions'
import type { Metadata } from 'next'

interface Props {
  params: Promise<{ bbsId: string; idx: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { bbsId, idx } = await params
  try {
    const res = await getArticle(bbsId, Number(idx))
    return { title: res.data.title }
  } catch {
    return { title: '게시글' }
  }
}

export default async function ArticlePage({ params }: Props) {
  const { bbsId, idx } = await params

  let article
  try {
    const res = await getArticle(bbsId, Number(idx))
    article = res.data
  } catch {
    notFound()
  }

  return (
    <div className="space-y-4">
      {/* 글 본문 */}
      <article className="bg-white rounded-lg border border-gray-200">
        <header className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-start gap-2">
            {article.is_notice === 1 && (
              <span className="text-xs font-semibold text-orange-500 mt-0.5 shrink-0">[공지]</span>
            )}
            <h1 className="text-xl font-bold text-gray-900 leading-snug">{decodeHtml(article.title)}</h1>
          </div>
          <div className="flex gap-4 mt-2 text-xs text-gray-400">
            <span>{article.nickname}</span>
            <span>{dayjs.unix(article.timestamp_insert).format('YYYY-MM-DD HH:mm')}</span>
            <span>조회 {article.hit_count}</span>
            <span>댓글 {article.comment_count}</span>
          </div>
        </header>

        <div
          className="px-6 py-6 prose max-w-none text-gray-800 text-sm"
          dangerouslySetInnerHTML={{ __html: decodeHtmlContent(article.contents) }}
        />

        {/* 첨부파일 */}
        {article.files && article.files.length > 0 && (
          <div className="px-6 py-3 border-t border-gray-100 flex flex-wrap gap-2">
            {article.files.map((f) => (
              <a
                key={f.idx}
                href={`/api/v1/files/${f.idx}/download`}
                className="text-xs text-blue-600 hover:underline border border-blue-200 rounded px-2 py-0.5"
              >
                📎 {f.original_filename}
              </a>
            ))}
          </div>
        )}

        {/* 태그 */}
        {article.tags && article.tags.length > 0 && (
          <div className="px-6 py-3 border-t border-gray-100 flex flex-wrap gap-1">
            {article.tags.map((t, i) => (
              <span key={i} className="text-xs bg-gray-100 text-gray-600 rounded px-2 py-0.5">
                #{t.tag}
              </span>
            ))}
          </div>
        )}
      </article>

      {/* 댓글 */}
      {article.comments && article.comments.length > 0 && (
        <section className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
          <h2 className="px-4 py-3 text-sm font-semibold text-gray-700">
            댓글 {article.comments.length}
          </h2>
          {article.comments.map((c) => (
            <div key={c.idx} className="px-4 py-3">
              <div className="flex gap-2 text-xs text-gray-400 mb-1">
                <span className="font-medium text-gray-700">{c.nickname}</span>
                <span>{dayjs.unix(c.timestamp_insert).format('YYYY-MM-DD HH:mm')}</span>
              </div>
              <p className="text-sm text-gray-800 whitespace-pre-wrap">{c.comment}</p>
            </div>
          ))}
        </section>
      )}

      {/* 버튼 영역 */}
      <div className="flex justify-between items-center">
        <Link
          href={`/boards/${bbsId}`}
          className="text-sm text-gray-600 border border-gray-300 rounded px-4 py-1.5 hover:border-blue-400"
        >
          목록으로
        </Link>
        {/* 본인 글일 때만 수정/삭제 표시 (클라이언트 컴포넌트) */}
        <ArticleActions
          bbsId={bbsId}
          idx={Number(idx)}
          authorIdx={article.user_idx ?? 0}
        />
      </div>
    </div>
  )
}
