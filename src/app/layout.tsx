import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import Navigation from '@/components/layout/Navigation'
import Footer from '@/components/layout/Footer'
import { getPopups } from '@/lib/api'
import PopupZone from '@/components/cms/PopupZone'
import type { Popup } from '@/types'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: 'CI4 Board',
  description: 'CI4 Board',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let popups: Popup[] = []
  try {
    const res = await getPopups()
    popups = res.data ?? []
  } catch {
    popups = []
  }

  return (
    <html lang="ko" className={geist.variable}>
      <body className="min-h-screen flex flex-col bg-gray-50 text-gray-900 antialiased">
        <Navigation />
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
          {children}
        </main>
        <Footer />
        {popups.length > 0 && <PopupZone popups={popups} />}
      </body>
    </html>
  )
}
