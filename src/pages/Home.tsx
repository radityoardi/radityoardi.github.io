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
            className="github-link"
            href="https://github.com/radityoardi"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Radityo Ardi on GitHub"
            title="GitHub"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 .297a12 12 0 0 0-3.797 23.385c.6.111.82-.261.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.84 1.237 1.84 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.604-2.665-.304-5.466-1.333-5.466-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.536-1.524.117-3.176 0 0 1.008-.322 3.301 1.23a11.5 11.5 0 0 1 6.006 0c2.291-1.552 3.297-1.23 3.297-1.23.655 1.652.243 2.873.12 3.176.77.84 1.235 1.91 1.235 3.221 0 4.61-2.805 5.624-5.475 5.921.43.372.814 1.102.814 2.222 0 1.604-.015 2.896-.015 3.286 0 .319.216.694.825.576A12.001 12.001 0 0 0 12 .297z" />
            </svg>
          </a>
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
