const ENTITIES: Record<string, string> = {
  '&amp;':  '&',
  '&lt;':   '<',
  '&gt;':   '>',
  '&quot;': '"',
  '&#39;':  "'",
  '&apos;': "'",
  '&nbsp;': ' ',
}

const ENTITY_RE = /&(?:amp|lt|gt|quot|#39|apos|nbsp);/g

/** 평문 필드(제목·닉네임 등)의 HTML 엔터티를 디코딩한다. */
export function decodeHtml(str: string | null | undefined): string {
  if (!str) return ''
  return str.replace(ENTITY_RE, (m) => ENTITIES[m] ?? m)
}

/**
 * HTML 콘텐츠의 이중 인코딩(&amp;quot; → &quot;)만 풀어준다.
 * dangerouslySetInnerHTML에 넘기기 전에 사용.
 * 브라우저가 처리할 수 있는 단순 엔터티(&quot; → ")는 건드리지 않는다.
 */
export function decodeHtmlContent(html: string | null | undefined): string {
  if (!html) return ''
  return html.replace(/&amp;(#?\w+;)/g, '&$1')
}
