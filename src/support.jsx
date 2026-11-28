import React from 'react'
import { createRoot } from 'react-dom/client'
import { FaArrowRight } from 'react-icons/fa'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import useTheme from './useTheme'
import './index.css'
import styles from './support.module.css'

const projects = [
  { name: 'LunchVoice', purpose: 'Surveys and feedback tools for communities.', link: 'https://lunchvoice.com/' },
  { name: 'AfterCard', purpose: 'A place to make and share typography-driven designs.', link: 'https://aftercard.kpnsolute.com/' },
  { name: 'ePaperclip', purpose: 'Tools for running your own AI workers and managing the machines behind them.', link: 'https://papercliped.co/epaperclip' },
]

function Support() {
  const { theme, toggleTheme } = useTheme()
  return (
    <>
      <Navbar theme={theme} toggleTheme={toggleTheme} supportPage />
      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="support-title">
          <p className={styles.eyebrow}>Independent projects · Jeremiah McDowell</p>
          <h1 id="support-title">Support my work</h1>
          <p>I build tools for people who want to hear from their communities, make something of their own, or run their own software. This is one place to follow and support what I’m building.</p>
          <a className={styles.cta} href="#projects-to-support">Explore the projects <FaArrowRight aria-hidden="true" size={13} /></a>
        </section>
        <section className={styles.projects} id="projects-to-support" aria-labelledby="projects-title">
          <h2 id="projects-title">Try it. Share it. Tell me what’s missing.</h2>
          <p>Try a project, send it to someone who might use it, or <a href={import.meta.env.BASE_URL + '#contact'}>tell me what could be better</a>. All three help me decide what to build next.</p>
          <ul className={styles.grid}>
            {projects.map(({ name, purpose, link }) => (
              <li key={name}>
                <a className={styles.card} href={link}>
                  <h3>{name} <FaArrowRight aria-hidden="true" size={13} /></h3>
                  <p>{purpose}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <aside className={styles.note}>Looking to hire me for a project? <a href={import.meta.env.BASE_URL + '#services'}>See my services</a>.</aside>
      </main>
      <Footer />
    </>
  )
}

createRoot(document.getElementById('root')).render(<React.StrictMode><Support /></React.StrictMode>)