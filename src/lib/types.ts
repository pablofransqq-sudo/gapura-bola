export type Visibility = 'public' | 'unlisted' | 'private'

export interface Gallery {
  id: string
  slug: string
  title: string
  visibility: Visibility
  created_at: string
  owner_id: string
}

export interface ImageRecord {
  id: string
  gallery_id: string
  name: string
  size: number
  mime_type: string
  storage_path: string
  created_at: string
  url?: string
}

export interface GalleryPayload {
  gallery: Gallery
  images: ImageRecord[]
}
