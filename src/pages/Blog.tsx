import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BlogPost, fetchBlogPosts, getBlogPostDateLabel } from '../lib/blogs'

export default function Blog() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Radityo Ardi - Blog'
  }, [])

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchBlogPosts()
        setPosts(data)
      } catch (err: any) {
        setError(err?.message || 'Failed to load blog posts.')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  if (loading) {
    return (
      <section className="page blog-page">
        <h1>Blog</h1>
        <p>Loading posts…</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="page blog-page">
        <h1>Blog</h1>
        <p className="error">{error}</p>
      </section>
    )
  }

  return (
    <section className="page blog-page">
      <h1>Blog</h1>
      <div className="blog-grid">
        {posts.map((post) => (
          <Link
            key={post.id}
            to={`/blog/${post.id}`}
            className={`blog-card${post.imageUrl ? '' : ' blog-card-no-image'}`}
          >
            {post.imageUrl ? (
              <img src={post.imageUrl} alt={post.title} className="blog-card-image" />
            ) : null}
            <div className="blog-card-body">
              <h2>{post.title}</h2>
              <div className="blog-card-date">
                {getBlogPostDateLabel(post.created)}
                {post.readTime ? ` • ${post.readTime}` : ''}
              </div>
              <p>{post.excerpt || 'Read more...'}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
