import Link from 'next/link'
import Image from 'next/image'
import { getMenus, getSiteConfig } from '@/lib/api'
import NavAuth from './NavAuth'
import type { MenuItem } from '@/types'

function NavItem({ item }: { item: MenuItem }) {
  return (
    <li className="relative group">
      <Link
        href={item.url || '#'}
        target={item.target}
        rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
        className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-orange-500 transition-colors"
      >
        {item.label}
      </Link>

      {item.children && item.children.length > 0 && (
        <ul className="absolute left-0 top-full hidden group-hover:block bg-white border border-gray-200 rounded shadow-lg min-w-40 z-10">
          {item.children.map((child) => (
            <li key={child.idx}>
              <Link
                href={child.url || '#'}
                target={child.target}
                rel={child.target === '_blank' ? 'noopener noreferrer' : undefined}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-600"
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

// Server Component — CMS 메뉴 SSR + ISR(revalidate: 300), 사이트 설정 ISR(revalidate: 60)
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
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-30 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 flex items-center h-14 gap-2">

        {/* 로고 */}
        <Link href="/" className="flex items-center gap-2 shrink-0 mr-3 group">
          <Image
            src="/ci-logo.png"
            alt="CI4 Board"
            width={32}
            height={32}
            className="group-hover:scale-105 transition-transform"
            priority
          />
          <span className="font-bold text-gray-800 group-hover:text-orange-500 transition-colors text-[15px] leading-tight">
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
