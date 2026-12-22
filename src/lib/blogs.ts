export type BlogPost = {
  id: string
  title: string
  url: string
  created: string
  excerpt: string
  bodyHtml: string
  imageUrl?: string
  readTime?: string
}

export type BlogAttachment = {
  id: string
  title: string
  mediaType?: string
  fileSize?: number
  imageUrl?: string
}

type ApiBlog = {
  id?: string | number
  title?: string
  createdAt?: string | number | null
  webUrl?: string
  bodyHtml?: string
  imageUrl?: string
}

type BlogsResponse = {
  blogs?: ApiBlog[]
}

type BlogResponse = {
  blog?: ApiBlog
}

type BlogAttachmentsResponse = {
  attachments?: Array<{
    id?: string | number
    title?: string
    mediaType?: string
    fileSize?: number
    imageUrl?: string
  }>
}

const BLOGS_API_URL = 'https://svc.radityoardi.qzz.io/api/blogs'

function stripHtml(html: string) {
  if (!html) return ''

  const doc = new DOMParser().parseFromString(html, 'text/html')
  return (doc.body.textContent || '')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeDate(value?: string | number | null) {
  if (value == null || value === '') return ''

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString()
}

function resolveImageUrl(source: string, pageUrl?: string) {
  const trimmed = source.trim()
  if (!trimmed) return undefined
  if (/^data:image\//i.test(trimmed)) return trimmed

  try {
    const pageOrigin = pageUrl ? new URL(pageUrl).origin : 'https://radityoardi.atlassian.net'
    const baseUrl = `${pageOrigin}/wiki/`
    const path = trimmed.startsWith('/download/') ? `/wiki${trimmed}` : trimmed
    const resolved = new URL(path, baseUrl)
    return resolved.protocol === 'http:' || resolved.protocol === 'https:' ? resolved.href : undefined
  } catch {
    return undefined
  }
}

function normalizeBlogHtml(html: string, pageUrl?: string) {
  if (!html) return { html, imageUrl: undefined }

  const doc = new DOMParser().parseFromString(html, 'text/html')
  let firstImageUrl: string | undefined

  for (const image of Array.from(doc.querySelectorAll('img'))) {
    const source = image.getAttribute('data-src') || image.getAttribute('src') || ''
    const resolvedSource = resolveImageUrl(source, pageUrl)
    if (!resolvedSource) continue

    image.setAttribute('src', resolvedSource)
    image.removeAttribute('data-src')
    firstImageUrl ||= resolvedSource
  }

  return { html: doc.body.innerHTML, imageUrl: firstImageUrl }
}

function estimateReadTime(html: string) {
  const text = stripHtml(html)
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0
  return `${Math.max(1, Math.ceil(wordCount / 220))} min read`
}

function mapBlog(blog: ApiBlog): BlogPost {
  const rawHtml = typeof blog.bodyHtml === 'string' ? blog.bodyHtml : ''
  const { html: bodyHtml, imageUrl: bodyImageUrl } = normalizeBlogHtml(rawHtml, blog.webUrl)
  const imageUrl = bodyImageUrl || (blog.imageUrl ? resolveImageUrl(blog.imageUrl, blog.webUrl) : undefined)
  const excerpt = stripHtml(bodyHtml)

  return {
    id: String(blog.id),
    title: blog.title?.trim() || 'Untitled blog',
    url: blog.webUrl || '#',
    created: normalizeDate(blog.createdAt),
    excerpt: excerpt.slice(0, 220),
    bodyHtml,
    imageUrl,
    readTime: estimateReadTime(bodyHtml),
  }
}

async function requestBlogs(): Promise<BlogPost[]> {
  const response = await fetch(`${BLOGS_API_URL}?limit=25`, {
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    const details = (await response.text()).slice(0, 200)
    throw new Error(`Blog request failed (${response.status})${details ? `: ${details}` : '.'}`)
  }

  const data = (await response.json()) as BlogsResponse
  if (!data || !Array.isArray(data.blogs)) {
    throw new Error('The blogs API returned an unexpected response.')
  }

  return data.blogs
    .filter((blog) => blog && blog.id != null)
    .map(mapBlog)
    .sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime())
}

export function getBlogPostDateLabel(value?: string) {
  if (!value) return 'Date unavailable'

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function fetchBlogPosts() {
  return requestBlogs()
}

export async function fetchBlogPost(id: string) {
  const response = await fetch(`${BLOGS_API_URL}/${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    const details = (await response.text()).slice(0, 200)
    throw new Error(`Blog request failed (${response.status})${details ? `: ${details}` : '.'}`)
  }

  const data = (await response.json()) as BlogResponse
  if (!data?.blog || data.blog.id == null) {
    throw new Error('The blogs API returned an unexpected response.')
  }

  return mapBlog(data.blog)
}

export async function fetchBlogAttachments(id: string): Promise<BlogAttachment[]> {
  const response = await fetch(
    `${BLOGS_API_URL}/${encodeURIComponent(id)}/attachments`,
    { headers: { Accept: 'application/json' } }
  )

  if (!response.ok) {
    const details = (await response.text()).slice(0, 200)
    throw new Error(`Blog attachments request failed (${response.status})${details ? `: ${details}` : '.'}`)
  }

  const data = (await response.json()) as BlogAttachmentsResponse
  if (!data || !Array.isArray(data.attachments)) {
    throw new Error('The blog attachments API returned an unexpected response.')
  }

  return data.attachments
    .filter((attachment) => attachment && attachment.id != null)
    .map((attachment) => ({
      id: String(attachment.id),
      title: attachment.title || 'Blog attachment',
      mediaType: attachment.mediaType,
      fileSize: attachment.fileSize,
      imageUrl: attachment.imageUrl,
    }))
}