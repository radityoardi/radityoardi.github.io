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

type ApiBlog = {
  id?: string | number
  title?: string
  createdAt?: string | number | null
  webUrl?: string
  bodyHtml?: string
}

type BlogsResponse = {
  blogs?: ApiBlog[]
}

type BlogResponse = {
  blog?: ApiBlog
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

function extractImage(html: string) {
  if (!html) return undefined

  const doc = new DOMParser().parseFromString(html, 'text/html')
  const image = doc.querySelector('img')
  return image?.getAttribute('src') || image?.getAttribute('data-src') || undefined
}

function estimateReadTime(html: string) {
  const text = stripHtml(html)
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0
  return `${Math.max(1, Math.ceil(wordCount / 220))} min read`
}

function mapBlog(blog: ApiBlog): BlogPost {
  const bodyHtml = typeof blog.bodyHtml === 'string' ? blog.bodyHtml : ''
  const excerpt = stripHtml(bodyHtml)

  return {
    id: String(blog.id),
    title: blog.title?.trim() || 'Untitled blog',
    url: blog.webUrl || '#',
    created: normalizeDate(blog.createdAt),
    excerpt: excerpt.slice(0, 220),
    bodyHtml,
    imageUrl: extractImage(bodyHtml),
    readTime: estimateReadTime(bodyHtml),
  }
}

async function requestBlogs(): Promise<BlogPost[]> {
  const response = await fetch(BLOGS_API_URL, {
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