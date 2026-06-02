import Link from 'next/link'
import { notFound } from 'next/navigation'
import dayjs from 'dayjs'
import { getArticle, getBoard } from '@/lib/api'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import ArticleActions from '@/components/board/ArticleActions'
import CommentsSection from '@/components/board/CommentsSection'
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
  let bbsName = bbsId

  try {
    const [articleRes, boardRes] = await Promise.allSettled([
      getArticle(bbsId, Number(idx)),
      getBoard(bbsId),
    ])
    if (articleRes.status === 'rejected') notFound()
    article  = articleRes.value.data
    if (boardRes.status === 'fulfilled') bbsName = boardRes.value.data?.bbs_name ?? bbsId
  } catch {
    notFound()
  }

  return (
    <div className="space-y-4">
      {/* 게시판 제목 */}
      <div className="flex items-center gap-2">
        <Link
          href={`/boards/${bbsId}`}
          className="text-sm font-semibold text-gray-700 hover:text-blue-600 transition-colors"
        >
          {decodeHtml(bbsName)}
        </Link>
        <span className="text-gray-300 text-sm">›</span>
        <span className="text-sm text-gray-400 truncate">{decodeHtml(article.title)}</span>
      </div>

      {/* 글 본문 */}
      <article className="bg-white rounded-lg border border-gray-200">
        <header className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-start gap-2">
            {Number(article.is_notice) === 1 && (
              <span className="text-xs font-semibold text-orange-500 mt-0.5 shrink-0">[공지]</span>
            )}
            <h1 className="text-xl font-bold text-gray-900 leading-snug">{decodeHtml(article.title)}</h1>
          </div>
          <div className="flex gap-4 mt-2 text-xs text-gray-400">
            <span>{decodeHtml(article.nickname)}</span>
            <span>{dayjs.unix(article.timestamp_insert).format('YYYY-MM-DD HH:mm')}</span>
            <span>조회 {article.hit_count}</span>
            <span>댓글 {article.comment_count}</span>
          </div>
        </header>

        <div
          className="px-6 py-6 article-content max-w-none text-gray-800 text-sm"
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

      {/* 목록 / 수정·삭제 */}
      <div className="flex justify-between items-center">
        <Link
          href={`/boards/${bbsId}`}
          className="text-sm text-gray-600 border border-gray-300 rounded px-4 py-1.5 hover:border-blue-400 transition-colors"
        >
          목록으로
        </Link>
        <ArticleActions
          bbsId={bbsId}
          idx={Number(idx)}
          authorIdx={article.user_idx ?? 0}
        />
      </div>

      {/* 댓글 */}
      <CommentsSection
        bbsId={bbsId}
        articleIdx={Number(idx)}
        initialComments={article.comments ?? []}
        myUserIdx={article.user_idx}
      />
    </div>
  )
}
