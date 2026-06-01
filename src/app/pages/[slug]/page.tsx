import { notFound } from 'next/navigation'
import { getCmsPage } from '@/lib/api'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import type { Metadata } from 'next'
import dayjs from 'dayjs'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  try {
    const res = await getCmsPage(slug)
    return { title: res.data.title }
  } catch {
    return { title: '페이지' }
  }
}

export default async function CmsPageDetail({ params }: Props) {
  const { slug } = await params

  let page
  try {
    const res = await getCmsPage(slug)
    page = res.data
  } catch {
    notFound()
  }

  return (
    <article className="bg-white rounded-lg border border-gray-200 p-8">
      <header className="mb-6 pb-4 border-b border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900">{decodeHtml(page.title)}</h1>
        <p className="text-xs text-gray-400 mt-2">
          {dayjs.unix(page.timestamp_insert).format('YYYY-MM-DD')}
          {page.timestamp_update && ` (수정: ${dayjs.unix(page.timestamp_update).format('YYYY-MM-DD')})`}
        </p>
      </header>
      {/* dangerouslySetInnerHTML — 서버 sanitize(#25) 완료 후 안전 */}
      <div
        className="prose max-w-none text-gray-800"
        dangerouslySetInnerHTML={{ __html: decodeHtmlContent(page.contents) }}
      />
    </article>
  )
}
