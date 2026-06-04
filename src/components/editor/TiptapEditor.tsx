'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { common, createLowlight } from 'lowlight'
import { useEffect, useRef, useState } from 'react'
import LibraryPicker from './LibraryPicker'

const lowlight = createLowlight(common)

// ── 툴바 버튼 ─────────────────────────────────────────────────────────────

function ToolBtn({
  onClick,
  active,
  disabled,
  title,
  children,
}: {
  onClick: () => void
  active?: boolean
  disabled?: boolean
  title: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`px-2 py-1 rounded text-sm transition-colors ${
        active
          ? 'bg-blue-600 text-white'
          : 'text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed'
      }`}
    >
      {children}
    </button>
  )
}

function Divider() {
  return <span className="w-px h-5 bg-gray-200 mx-1" />
}

// ── 에디터 툴바 ─────────────────────────────────────────────────────────────

function Toolbar({ editor }: { editor: ReturnType<typeof useEditor> }) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading]     = useState(false)
  const [uploadPublic, setUploadPublic] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)

  if (!editor) return null

  const setLink = () => {
    const prev = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('링크 URL', prev ?? 'https://')
    if (url === null) return
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url, target: '_blank' }).run()
  }

  const addImageByUrl = () => {
    const url = window.prompt('이미지 URL')
    if (url) editor.chain().focus().setImage({ src: url }).run()
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editor) return

    setUploading(true)
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('user_token') : null
      const formData = new FormData()
      formData.append('image', file)
      formData.append('is_public', uploadPublic ? '1' : '0')

      const res = await fetch('/api/v1/files/wysiwyg', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      })
      const json = await res.json()

      if (!res.ok || !json.success) {
        alert(json.message ?? '이미지 업로드에 실패했습니다.')
        return
      }

      editor.chain().focus().setImage({ src: json.data.url }).run()
    } catch {
      alert('이미지 업로드에 실패했습니다.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const insertFromLibrary = (url: string, name: string, mime: string) => {
    if (mime.startsWith('image/')) {
      editor.chain().focus().setImage({ src: url, alt: name } as any).run()
    } else {
      editor.chain().focus().insertContent(
        `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`
      ).run()
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-gray-200 bg-gray-50 rounded-t-lg">
      {/* 되돌리기 */}
      <ToolBtn title="실행취소" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>↩</ToolBtn>
      <ToolBtn title="다시실행" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>↪</ToolBtn>
      <Divider />

      {/* 제목 */}
      <ToolBtn title="제목1" active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>H1</ToolBtn>
      <ToolBtn title="제목2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</ToolBtn>
      <ToolBtn title="제목3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</ToolBtn>
      <Divider />

      {/* 인라인 서식 */}
      <ToolBtn title="굵게" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><b>B</b></ToolBtn>
      <ToolBtn title="기울임" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><i>I</i></ToolBtn>
      <ToolBtn title="밑줄" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></ToolBtn>
      <ToolBtn title="취소선" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><s>S</s></ToolBtn>
      <ToolBtn title="인라인 코드" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}>{'<>'}</ToolBtn>
      <Divider />

      {/* 정렬 */}
      <ToolBtn title="왼쪽 정렬" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>≡</ToolBtn>
      <ToolBtn title="가운데 정렬" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>≡</ToolBtn>
      <ToolBtn title="오른쪽 정렬" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>≡</ToolBtn>
      <Divider />

      {/* 목록 */}
      <ToolBtn title="불릿 목록" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>• 목록</ToolBtn>
      <ToolBtn title="번호 목록" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. 목록</ToolBtn>
      <Divider />

      {/* 블록 */}
      <ToolBtn title="인용구" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>"인용"</ToolBtn>
      <ToolBtn title="코드 블록" active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>코드</ToolBtn>
      <ToolBtn title="구분선" onClick={() => editor.chain().focus().setHorizontalRule().run()}>—</ToolBtn>
      <Divider />

      {/* 링크 */}
      <ToolBtn title="링크" active={editor.isActive('link')} onClick={setLink}>🔗</ToolBtn>

      {/* 이미지 — URL 입력 */}
      <ToolBtn title="이미지 URL" onClick={addImageByUrl}>🖼</ToolBtn>

      {/* 이미지 — 파일 업로드 (공용 토글 포함) */}
      <button
        type="button"
        title={uploadPublic ? '공용으로 업로드 (클릭하여 비공개로 전환)' : '비공개로 업로드 (클릭하여 공용으로 전환)'}
        onClick={() => setUploadPublic((v) => !v)}
        className={`px-1.5 py-1 rounded text-xs transition-colors border ${
          uploadPublic
            ? 'border-green-400 bg-green-50 text-green-700'
            : 'border-gray-200 text-gray-400 hover:border-gray-300'
        }`}
      >
        {uploadPublic ? '🌐' : '🔒'}
      </button>
      <button
        type="button"
        title={uploading ? '업로드 중...' : `이미지 파일 업로드 (${uploadPublic ? '공용' : '비공개'})`}
        disabled={uploading}
        onClick={() => fileInputRef.current?.click()}
        className="px-2 py-1 rounded text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {uploading ? '⏳' : '📁'}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handleFileSelect}
      />
      <Divider />

      {/* 파일 라이브러리 */}
      <ToolBtn title="파일 라이브러리에서 삽입" onClick={() => setLibraryOpen(true)}>📚</ToolBtn>

      <LibraryPicker
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={insertFromLibrary}
      />
    </div>
  )
}

// ── 메인 컴포넌트 ──────────────────────────────────────────────────────────

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  minHeight?: number
}

export default function TiptapEditor({ value, onChange, placeholder = '내용을 입력하세요.', minHeight = 320 }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false, link: false, underline: false }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      Image,
      Placeholder.configure({ placeholder }),
      CodeBlockLowlight.configure({ lowlight }),
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: 'outline-none prose max-w-none text-sm text-gray-800 bg-white px-4 py-3',
        style: `min-height: ${minHeight}px`,
      },
    },
  })

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    if (value && editor.getHTML() !== value) {
      editor.commands.setContent(value)
    }
  }, [value, editor])

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden focus-within:border-blue-400 transition-colors bg-white">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}
