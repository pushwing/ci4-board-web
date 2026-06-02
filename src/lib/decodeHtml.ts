const ENTITIES: Record<string, string> = {
  '&amp;':  '&',
  '&lt;':   '<',
  '&gt;':   '>',
  '&quot;': '"',
  '&#39;':  "'",
  '&apos;': "'",
  '&nbsp;': ' ',
}

const ENTITY_RE = /&(?:amp|lt|gt|quot|#39|apos|nbsp);/g

/** 평문 필드(제목·닉네임 등)의 HTML 엔터티를 디코딩한다. */
export function decodeHtml(str: string | null | undefined): string {
  if (!str) return ''
  return str.replace(ENTITY_RE, (m) => ENTITIES[m] ?? m)
}

/**
 * HTML 콘텐츠를 dangerouslySetInnerHTML에 넘기기 전에 정규화한다.
 *
 * 구 시스템이 htmlspecialchars()로 인코딩한 경우:
 *   &lt;p&gt;text&lt;/p&gt;  →  <p>text</p>   (태그 복원)
 *
 * 이중 인코딩된 경우 (&amp; 를 먼저 풀어서 단일 인코딩으로 만든 뒤 태그 복원):
 *   &amp;lt;p&amp;gt;  →  &lt;p&gt;  →  <p>
 *
 * Tiptap 등 현행 에디터로 작성된 올바른 HTML은 변경되지 않는다.
 */
export function decodeHtmlContent(html: string | null | undefined): string {
  if (!html) return ''
  return html
    .replace(/&amp;/g,  '&')   // 이중 인코딩 해제 먼저
    .replace(/&lt;/g,   '<')
    .replace(/&gt;/g,   '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g,  "'")
}
