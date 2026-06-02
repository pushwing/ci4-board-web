import Link from 'next/link'
import Image from 'next/image'
import { getMenus, getSiteConfig } from '@/lib/api'
import { decodeHtml } from '@/lib/decodeHtml'
import NavAuth from './NavAuth'
import type { MenuItem } from '@/types'

function NavItem({ item }: { item: MenuItem }) {
  return (
    <li className="relative group">
      <Link
        href={item.url || '#'}
        target={item.target}
        rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
        className="px-3 py-2 text-sm font-medium text-orange-100/80 hover:text-yellow-300 transition-colors"
      >
        {decodeHtml(item.label)}
      </Link>

      {item.children && item.children.length > 0 && (
        <ul className="absolute left-0 top-full hidden group-hover:block bg-[#1c0800] border border-orange-900/50 rounded-b shadow-lg shadow-orange-950/50 min-w-40 z-10">
          {item.children.map((child) => (
            <li key={child.idx}>
              <Link
                href={child.url || '#'}
                target={child.target}
                rel={child.target === '_blank' ? 'noopener noreferrer' : undefined}
                className="block px-4 py-2 text-sm text-orange-100/80 hover:text-yellow-300 hover:bg-orange-950/60 transition-colors"
              >
                {decodeHtml(child.label)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export default async function Navigation() {
  let menus: MenuItem[] = []
  let siteName = 'CI4 Board'

  const [menusResult, configResult] = await Promise.allSettled([getMenus(), getSiteConfig()])

  if (menusResult.status === 'fulfilled') menus = menusResult.value.data ?? []
  if (configResult.status === 'fulfilled') {
    const val = configResult.value.data?.browser_title_fix_value?.trim()
    if (val) siteName = val
  }

  return (
    <nav
      className="sticky top-0 z-30 shadow-lg shadow-orange-950/40"
      style={{ background: 'linear-gradient(135deg, #160600 0%, #2e0e00 40%, #3d1500 60%, #1e0800 100%)' }}
    >
      {/* 하단 불꽃 라인 */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px]"
        style={{ background: 'linear-gradient(to right, transparent, #f97316 25%, #facc15 50%, #f97316 75%, transparent)' }}
      />

      <div className="max-w-5xl mx-auto px-4 flex items-center h-14 gap-2">

        {/* 로고 */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 mr-4 group">
          <Image
            src="/ci-logo.png"
            alt="CI4 Board"
            width={34}
            height={34}
            className="drop-shadow-[0_0_10px_rgba(249,115,22,0.7)] group-hover:drop-shadow-[0_0_16px_rgba(250,204,21,0.9)] group-hover:scale-110 transition-all duration-200"
            priority
          />
          <span
            className="font-bold text-[15px] tracking-wide group-hover:text-yellow-300 transition-colors duration-200"
            style={{ color: '#ffb366' }}
          >
            {siteName}
          </span>
        </Link>

        {/* CMS 메뉴 */}
        {menus.length > 0 && (
          <ul className="flex items-center gap-0.5 flex-1">
            {menus.map((item) => (
              <NavItem key={item.idx} item={item} />
            ))}
          </ul>
        )}

        {/* 인증 영역 */}
        <div className="ml-auto shrink-0">
          <NavAuth />
        </div>
      </div>
    </nav>
  )
}
