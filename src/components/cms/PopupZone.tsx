'use client'

import { useState, useEffect } from 'react'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import type { Popup } from '@/types'

interface Props {
  popups: Popup[]
}

export default function PopupZone({ popups }: Props) {
  const [dismissed, setDismissed] = useState<Set<number>>(new Set())
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const stored = sessionStorage.getItem('dismissed_popups')
    if (stored) setDismissed(new Set(JSON.parse(stored)))
    setMounted(true)
  }, [])

  const dismiss = (idx: number) => {
    const next = new Set(dismissed).add(idx)
    setDismissed(next)
    sessionStorage.setItem('dismissed_popups', JSON.stringify([...next]))
  }

  if (!mounted) return null

  const visible = popups.filter((p) => !dismissed.has(p.idx))
  if (!visible.length) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="flex flex-col gap-4 max-w-lg w-full mx-4">
        {visible.map((p) => (
          <div key={p.idx} className="bg-white rounded-lg shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <span className="font-semibold text-sm">{decodeHtml(p.title)}</span>
              <button
                onClick={() => dismiss(p.idx)}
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
                onClick={() => dismiss(p.idx)}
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
