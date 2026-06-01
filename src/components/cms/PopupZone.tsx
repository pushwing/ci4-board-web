'use client'

import { useState, useEffect } from 'react'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import type { Popup } from '@/types'

interface Props {
  popups: Popup[]
}

const TODAY_KEY = 'popup_hide_today'
const today = () => new Date().toISOString().slice(0, 10)

function loadHiddenToday(): Set<number> {
  try {
    const raw = localStorage.getItem(TODAY_KEY)
    if (!raw) return new Set()
    const { date, ids } = JSON.parse(raw)
    if (date !== today()) return new Set()
    return new Set<number>(ids)
  } catch {
    return new Set()
  }
}

function saveHiddenToday(ids: Set<number>) {
  localStorage.setItem(TODAY_KEY, JSON.stringify({ date: today(), ids: [...ids] }))
}

export default function PopupZone({ popups }: Props) {
  // 세션 내 닫기 (새로고침하면 다시 나옴)
  const [sessionDismissed, setSessionDismissed] = useState<Set<number>>(new Set())
  // 오늘 닫기 (자정 지나면 다시 나옴)
  const [todayDismissed, setTodayDismissed] = useState<Set<number>>(new Set())
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setTodayDismissed(loadHiddenToday())
    setMounted(true)
  }, [])

  const dismissSession = (idx: number) => {
    setSessionDismissed((prev) => new Set(prev).add(idx))
  }

  const dismissToday = (idx: number) => {
    setTodayDismissed((prev) => {
      const next = new Set(prev).add(idx)
      saveHiddenToday(next)
      return next
    })
  }

  if (!mounted) return null

  const visible = popups.filter(
    (p) => !sessionDismissed.has(p.idx) && !todayDismissed.has(p.idx)
  )
  if (!visible.length) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="flex flex-col gap-4 max-w-lg w-full mx-4">
        {visible.map((p) => (
          <div key={p.idx} className="bg-white rounded-lg shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <span className="font-semibold text-sm">{decodeHtml(p.title)}</span>
              <button
                onClick={() => dismissSession(p.idx)}
                className="text-gray-400 hover:text-gray-600 text-lg leading-none"
                aria-label="닫기"
              >
                ✕
              </button>
            </div>
            <div
              className="p-4 text-sm prose max-w-none"
              dangerouslySetInnerHTML={{ __html: decodeHtmlContent(p.contents) }}
            />
            <div className="px-4 py-2 border-t flex justify-end">
              <button
                onClick={() => dismissToday(p.idx)}
                className="text-xs text-gray-500 hover:text-gray-800"
              >
                오늘 닫기
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
