'use server'

import { revalidatePath } from 'next/cache'

/** 게시글 수정·삭제 후 상세 페이지 캐시 무효화 */
export async function revalidateArticle(bbsId: string, idx: number) {
  revalidatePath(`/boards/${bbsId}/${idx}`)
  revalidatePath(`/boards/${bbsId}`)   // 목록 댓글 수 등도 갱신
}
