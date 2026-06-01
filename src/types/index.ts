export interface Banner {
  idx: number
  position: string
  image_path: string
  link_url: string | null
  sequence: number
}

export interface Popup {
  idx: number
  title: string
  contents: string
  position: string
}

export interface MenuItem {
  idx: number
  parent_idx: number | null
  label: string
  url: string
  target: '_self' | '_blank'
  sequence: number
  children?: MenuItem[]
}

export interface CmsPage {
  idx: number
  slug: string
  title: string
  contents: string
  timestamp_insert: number
  timestamp_update: number | null
}

export interface Board {
  idx: number
  bbs_id: string
  bbs_name: string
  list_count: string
}

export interface Article {
  idx: number
  title: string
  nickname: string
  comment_count: number
  hit_count: number
  is_notice: number | string
  timestamp_insert: number
}

export interface ArticleDetail extends Article {
  contents: string
  user_idx: number
  is_secret: number
  tags: { tag: string; sequence: number }[]
  urls: { url: string }[]
  files: { idx: number; original_filename: string; capacity: number }[]
  comments: Comment[]
}

export interface Comment {
  idx: number
  user_idx: number
  nickname: string
  comment: string
  timestamp_insert: number
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  message: string | null
}

export interface ApiListResponse<T> {
  success: boolean
  data: T[]
  meta: {
    page: number
    per_page: number
    total: number
    last_page: number
  }
}
