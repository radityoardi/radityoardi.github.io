import React, { useEffect, useState } from 'react'

type HomeIntroVariant = {
  paragraphs: string[]
}

const fallbackIntro: HomeIntroVariant = {
  paragraphs: [
    'I’m a technologist with 14 years of software engineering behind me, which means I’ve spent a lot of time turning coffee into code, translating vague business requests into working solutions, and pretending “it’s probably a minor issue” is a perfectly acceptable explanation for a production outage. I’ve built systems, fixed bugs, and survived enough sprint deadlines to know that software projects are really just organized chaos with better Jira tickets.',
    'Now I’m venturing into Business Analysis and Project Management, which is basically the same job but with more meetings, fewer semicolons, and a lot more explaining to people why the timeline “wasn’t actually unrealistic” until it became obviously unrealistic. I still love the technology, but I’ve learned that the real magic is connecting business goals, stakeholder expectations, and execution strategy—without accidentally turning everyone into a support ticket.',
  ],
}

export default function Home() {
  const [intro, setIntro] = useState<HomeIntroVariant>(fallbackIntro)

  useEffect(() => {
    document.title = 'Radityo Ardi - Home'
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadIntro() {
      try {
        const response = await fetch('/home-intros.json', { signal: controller.signal })
        if (!response.ok) throw new Error(`Intro request failed: ${response.status}`)

        const variants = (await response.json()) as HomeIntroVariant[]
        const availableVariants = variants.filter(
          (variant) => Array.isArray(variant.paragraphs) && variant.paragraphs.length > 0
        )

        if (availableVariants.length > 0) {
          const randomIndex = Math.floor(Math.random() * availableVariants.length)
          setIntro(availableVariants[randomIndex])
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          // Keep the fallback intro if the static content file cannot be loaded.
        }
      }
    }

    loadIntro()
    return () => controller.abort()
  }, [])

  return (
    <section className="page">
      <article>
        <h1>Hello World, I'm Radityo Ardi!</h1>
        {intro.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        <div className="home-social-links">
          <a
            className="linkedin-link"
            href="https://www.linkedin.com/in/radityoardi"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Radityo Ardi on LinkedIn"
            title="LinkedIn"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.35V9h3.414v1.561h.049c.476-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
          </a>
        </div>
      </article>
    </section>
  )
}
