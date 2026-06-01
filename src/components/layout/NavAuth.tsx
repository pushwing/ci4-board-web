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

  // 마운트 시 localStorage에서 auth 복원 (SSR→CSR 전환 후 1회만)
  useEffect(() => {
    if (!initialized) initFromStorage()
  }, [initialized, initFromStorage])

  // 외부 클릭 시 드롭다운 닫기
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
    try { await logout() } catch { /* 토큰 만료 등 무시 */ }
    clearAuth()
    setMenuOpen(false)
    router.push('/')
    router.refresh()
  }

  // 초기화 전 — 레이아웃 시프트 방지를 위해 자리만 유지
  if (!initialized) {
    return <div className="w-20 h-7" />
  }

  // 비로그인
  if (!token) {
    return (
      <Link
        href={`/login?redirect=${encodeURIComponent(pathname)}`}
        className="text-sm text-gray-600 hover:text-blue-600 transition-colors"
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
        className="flex items-center gap-1.5 text-sm text-gray-700 hover:text-blue-600 transition-colors"
      >
        <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
          {nickname?.[0] ?? '?'}
        </span>
        <span>{nickname}</span>
        <svg className={`w-3 h-3 text-gray-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {menuOpen && (
        <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-gray-200 rounded shadow-lg z-20 py-1">
          <Link
            href="/messages/inbox"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <span>✉</span> 쪽지함
          </Link>
          <Link
            href="/profile"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <span>⚙</span> 정보수정
          </Link>
          {isAdmin && (
            <>
              <hr className="my-1 border-gray-100" />
              <a
                href={adminUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 font-medium"
              >
                <span>🛠</span> 운영자 페이지
              </a>
            </>
          )}
          <hr className="my-1 border-gray-100" />
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-gray-50"
          >
            <span>→</span> 로그아웃
          </button>
        </div>
      )}
    </div>
  )
}
