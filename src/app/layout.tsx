import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'
import { getPopups, getSiteConfig } from '@/lib/api'
import PopupZone from '@/components/cms/PopupZone'
import type { Popup } from '@/types'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: 'CI4 Board',
  description: 'CI4 Board',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let popups: Popup[] = []
  let siteBlockUsed = false
  let siteBlockContents = ''

  try {
    const config = await getSiteConfig()
    siteBlockUsed    = config.data.site_block_used === '1'
    siteBlockContents = config.data.site_block_contents ?? ''
  } catch {}

  try {
    const res = await getPopups()
    popups = res.data ?? []
  } catch {
    popups = []
  }

  return (
    <html lang="ko" className={geist.variable}>
      <body className="min-h-screen flex flex-col bg-gray-50 text-gray-900 antialiased">
        {siteBlockUsed ? (
          <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-10 py-12 max-w-md w-full text-center">
              <div className="text-4xl mb-4">🔧</div>
              <h1 className="text-lg font-bold text-gray-800 mb-3">서비스 점검 중</h1>
              {siteBlockContents ? (
                <p className="text-sm text-gray-500 whitespace-pre-wrap">{siteBlockContents}</p>
              ) : (
                <p className="text-sm text-gray-500">잠시 후 다시 접속해 주세요.</p>
              )}
            </div>
          </div>
        ) : (
          <>
            <Navigation />
            <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
              {children}
            </main>
            <Footer />
            {popups.length > 0 && <PopupZone popups={popups} />}
          </>
        )}
      </body>
    </html>
  )
}
