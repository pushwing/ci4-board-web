import Link from 'next/link'
import { getMenus } from '@/lib/api'
import type { MenuItem } from '@/types'

function NavItem({ item }: { item: MenuItem }) {
  return (
    <li className="relative group">
      <Link
        href={item.url || '#'}
        target={item.target}
        rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
        className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors"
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
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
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

// Server Component — 메뉴는 SSR + ISR(revalidate: 300)
export default async function Navigation() {
  let menus: MenuItem[] = []
  try {
    const res = await getMenus()
    menus = res.data ?? []
  } catch {
    menus = []
  }

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-5xl mx-auto px-4 flex items-center h-14">
        <Link href="/" className="font-bold text-blue-600 mr-8 shrink-0">
          CI4 Board
        </Link>
        <ul className="flex items-center gap-1">
          {menus.map((item) => (
            <NavItem key={item.idx} item={item} />
          ))}
        </ul>
      </div>
    </nav>
  )
}
