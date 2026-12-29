import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

const sections = [
  ['overview', 'Overview'], ['performance', 'Financials'], ['journey', 'Journey'], ['quality', 'Data quality'],
] as const

export function BrandMark() {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className="brand-mark">
      <rect width="36" height="36" rx="10" fill="#087D72" />
      <path d="M8 23.5 17.9 18 28 23.5 18 29 8 23.5Z" fill="#83D7C6" />
      <path d="M8 17.5 17.9 12 28 17.5 18 23 8 17.5Z" fill="#C0F0DF" />
      <path d="M8 11.5 17.9 6 28 11.5 18 17 8 11.5Z" fill="white" />
    </svg>
  )
}

export function Header({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string>('overview')
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let current = 'overview'
      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 72
      for (const [id] of sections) {
        const element = document.getElementById(id)
        if (element && element.getBoundingClientRect().top <= headerHeight + 40) current = id
      }
      const height = document.documentElement.scrollHeight
      if (height > window.innerHeight + 2 && window.scrollY + window.innerHeight >= height - 2 &&
        document.getElementById('quality')) current = 'quality'
      setActive(current)
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    const initialSection = sections.find(([id]) => location.hash === '#' + id)
    if (initialSection) {
      document.getElementById(initialSection[0])?.scrollIntoView({ block: 'start' })
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <header className="site-header">
      <div className="header-inner page-width">
        <a className="brand" href="#overview" aria-label="FileSure, overview">
          <BrandMark /><span>FileSure</span>
        </a>
        <span className="header-divider" aria-hidden="true" />
        <span className="workspace-label">Company intelligence</span>
        <nav aria-label="Company profile sections">
          {sections.map(([id, label]) => (
            <a key={id} href={'#' + id} className={active === id ? 'nav-link active' : 'nav-link'}
              aria-current={active === id ? 'location' : undefined}>{label}</a>
          ))}
        </nav>
        {children}
      </div>
    </header>
  )
}
