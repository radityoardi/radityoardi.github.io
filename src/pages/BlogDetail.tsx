import React, { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import DOMPurify from 'dompurify'
import parse, { Element as ParsedElement, Text as ParsedText } from 'html-react-parser'
import ShikiHighlighter from 'react-shiki'
import { BlogPost, fetchBlogAttachments, fetchBlogPost, getBlogPostDateLabel } from '../lib/blogs'

function getTextContent(node: unknown): string {
  if (node instanceof ParsedText) return node.data
  if (node instanceof ParsedElement) return node.children.map(getTextContent).join('')
  return ''
}

function decodeXmlText(value: string) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function escapeHtmlText(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function readStatusParameter(macroBody: string, name: string) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = macroBody.match(
    new RegExp(`<ac:parameter\\b[^>]*\\bac:name=["']${escapedName}["'][^>]*>([\\s\\S]*?)<\\/ac:parameter>`, 'i')
  )
  return match ? decodeXmlText(match[1].replace(/<[^>]*>/g, '').trim()) : ''
}

function getStatusTone(colour: string) {
  const normalized = colour.trim().toLowerCase()
  if (['green', '#abf5d1', '#c1f0c1'].includes(normalized)) return 'green'
  if (['red', '#ffbdad', '#ffebe6'].includes(normalized)) return 'red'
  if (['yellow', '#fff7d6', '#f8e6a0'].includes(normalized)) return 'yellow'
  if (['blue', '#deebff', '#b8acf6'].includes(normalized)) return 'blue'
  return 'neutral'
}

function renderConfluenceStatusMacros(html: string) {
  return html.replace(
    /<ac:structured-macro\b(?=[^>]*\bac:name=["']status["'])[^>]*>([\s\S]*?)<\/ac:structured-macro>/gi,
    (_, macroBody: string) => {
      const title = readStatusParameter(macroBody, 'title')
      if (!title) return ''

      const tone = getStatusTone(readStatusParameter(macroBody, 'colour'))
      return `<span class="confluence-status confluence-status--${tone}">${escapeHtmlText(title)}</span>`
    }
  )
}

function copyWithFallback(text: string) {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()

  const copied = document.execCommand('copy')
  textarea.remove()
  if (!copied) throw new Error('Clipboard copy failed')
}

function CopyableCodeBlock({ code, language }: { code: string; language: string }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (copyState === 'idle') return
    const timeout = window.setTimeout(() => setCopyState('idle'), 5000)
    return () => window.clearTimeout(timeout)
  }, [copyState])

  async function copyCode() {
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(code)
        } catch {
          copyWithFallback(code)
        }
      } else {
        copyWithFallback(code)
      }
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  const buttonLabel = copyState === 'copied'
    ? 'Code copied'
    : copyState === 'failed'
      ? 'Copy failed'
      : 'Copy code'
  const buttonIcon = copyState === 'copied'
    ? 'check'
    : copyState === 'failed'
      ? 'error_outline'
      : 'content_copy'

  return (
    <div className="shiki-code-wrap">
      <ShikiHighlighter
        className="blog-code-block"
        language={language}
        theme="dark-plus"
        showLanguage={false}
      >
        {code}
      </ShikiHighlighter>
      <button
        type="button"
        className={`blog-code-copy ${copyState}`}
        onClick={copyCode}
        aria-label={buttonLabel}
        title={buttonLabel}
      >
        <span className="material-icons" aria-hidden="true">{buttonIcon}</span>
      </button>
    </div>
  )
}

const languageAliases: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  sh: 'bash',
  shell: 'bash',
  yml: 'yaml',
  md: 'markdown',
  'c#': 'csharp',
  'c++': 'cpp',
  plaintext: 'text',
  plain: 'text',
}

export default function BlogDetail() {
  const { id } = useParams()
  const [post, setPost] = useState<BlogPost | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const renderedBody = useMemo(() => {
    if (!post) return null

    let codeBlockIndex = 0
    const htmlWithStatusBadges = renderConfluenceStatusMacros(post.bodyHtml)
    const safeHtml = DOMPurify.sanitize(htmlWithStatusBadges)

    return parse(safeHtml, {
      replace(node, index) {
        if (!(node instanceof ParsedElement) || node.name !== 'pre') return

        const codeNode = node.children.find(
          (child): child is ParsedElement =>
            child instanceof ParsedElement && child.name === 'code'
        )
        if (!codeNode) return

        const className = codeNode.attribs.class || ''
        const languageMatch = className.match(/(?:^|\s)language-([a-z0-9_+#.-]+)/i)
        const rawLanguage = languageMatch?.[1]?.toLowerCase() || 'text'
        const language = languageAliases[rawLanguage] || rawLanguage

        return (
          <CopyableCodeBlock
            key={`blog-code-${index}-${codeBlockIndex++}`}
            code={getTextContent(codeNode)}
            language={language}
          />
        )
      },
    })
  }, [post?.bodyHtml])

  useEffect(() => {
    document.title = 'Radityo Ardi - Blog'
  }, [])

  useEffect(() => {
    if (post?.title) {
      document.title = `Radityo Ardi - ${post.title}`
    }
  }, [post])

  useEffect(() => {
    async function load() {
      if (!id) {
        setError('Missing blog ID.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)
        const [data, attachments] = await Promise.all([
          fetchBlogPost(id),
          fetchBlogAttachments(id).catch(() => []),
        ])
        const attachmentImage = attachments.find((attachment) => attachment.imageUrl)?.imageUrl
        setPost({ ...data, imageUrl: data.imageUrl || attachmentImage })
      } catch (err: any) {
        setError(err?.message || 'Failed to load blog post.')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [id])

  if (loading) {
    return (
      <section className="page blog-detail-page">
        <p>Loading blog post…</p>
      </section>
    )
  }

  if (error || !post) {
    return (
      <section className="page blog-detail-page">
        <p className="error">{error || 'Post not found.'}</p>
        <Link to="/blog">Back to Blog</Link>
      </section>
    )
  }

  return (
    <section className="page blog-detail-page">
      <Link to="/blog" className="back-link">← Back to Blog</Link>
      <article className="blog-article">
        <div className="blog-detail-meta">{getBlogPostDateLabel(post.created)}</div>
        <h1>{post.title}</h1>
        {post.imageUrl && !/<img\b/i.test(post.bodyHtml) && (
          <img className="blog-detail-image" src={post.imageUrl} alt={post.title} />
        )}
        <div className="blog-content">{renderedBody}</div>
      </article>
    </section>
  )
}
