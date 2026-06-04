'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { logout } from '@/lib/clientApi'

export default function NavAuth() {
  const router = useRouter()
  const pathname = usePathname()
  const { token, nickname, groupIdx, initialized, initFromStorage, clearAuth } = useAuthStore()
  const isAdmin = groupIdx === 1
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL ?? 'http://localhost:5173'
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!initialized) initFromStorage()
  }, [initialized, initFromStorage])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = async () => {
    try { await logout() } catch { /* ignore */ }
    clearAuth()
    setMenuOpen(false)
    router.push('/')
    router.refresh()
  }

  if (!initialized) return <div className="w-20 h-7" />

  // 비로그인
  if (!token) {
    return (
      <Link
        href={`/login?redirect=${encodeURIComponent(pathname)}`}
        className="text-sm font-medium text-orange-200/80 hover:text-yellow-300 transition-colors"
      >
        로그인
      </Link>
    )
  }

  // 로그인 상태
  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setMenuOpen((o) => !o)}
        className="flex items-center gap-1.5 text-sm text-orange-100/80 hover:text-yellow-300 transition-colors"
      >
        <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ background: 'linear-gradient(135deg, #f97316, #dc2626)', color: '#fff' }}>
          {nickname?.[0] ?? '?'}
        </span>
        <span>{nickname}</span>
        <svg
          className={`w-3 h-3 text-orange-400/60 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {menuOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-44 rounded shadow-xl z-20 py-1 border border-orange-900/40"
          style={{ background: '#1c0800' }}
        >
          <Link
            href="/messages/inbox"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 px-4 py-2 text-sm text-orange-100/80 hover:text-yellow-300 hover:bg-orange-950/60 transition-colors"
          >
            <span>✉</span> 쪽지함
          </Link>
          <Link
            href="/library"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 px-4 py-2 text-sm text-orange-100/80 hover:text-yellow-300 hover:bg-orange-950/60 transition-colors"
          >
            <span>🗂</span> 내 파일
          </Link>
          <Link
            href="/profile"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 px-4 py-2 text-sm text-orange-100/80 hover:text-yellow-300 hover:bg-orange-950/60 transition-colors"
          >
            <span>⚙</span> 정보수정
          </Link>
          {isAdmin && (
            <>
              <hr className="my-1 border-orange-900/30" />
              <a
                href={adminUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-orange-300 hover:text-yellow-300 hover:bg-orange-950/60 transition-colors"
              >
                <span>🛠</span> 운영자 페이지
              </a>
            </>
          )}
          <hr className="my-1 border-orange-900/30" />
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-orange-950/60 transition-colors"
          >
            <span>→</span> 로그아웃
          </button>
        </div>
      )}
    </div>
  )
}
