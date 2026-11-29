import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FaArrowRight, FaHeart, FaRegCopy, FaShareAlt, FaStar } from 'react-icons/fa'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import useTheme from './useTheme'
import cashQr from './assets/cash-app-support.svg'
import initialGoal from '../public/support/goal.json'
import './index.css'
import styles from './support.module.css'

const fundrazr = 'https://fundrazr.com/02pN72'
const fundrazrCheckout = 'https://fundrazr.com/campaigns/02pN72/pay'
const cashApp = 'https://cash.app/$ogkpnworld'
const base = import.meta.env.BASE_URL
const canonical = 'https://jeremiahmcdowell-xo.github.io/Keynote/support/'
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const amount = cents => usd.format(cents / 100).replace(/\.00$/, '')
const projects = [
  { name: 'LunchVoice', purpose: 'Surveys and feedback tools for communities.', link: 'https://lunchvoice.com/' },
  { name: 'AfterCard', purpose: 'An art community for learning typography, creating original designs, and discovering work from other creators.', link: 'https://aftercard.kpnsolute.com/' },
  { name: 'ePaperclip', purpose: 'Tools for running your own AI workers and managing the machines behind them.', link: 'https://papercliped.co/epaperclip' },
]

function validGoal(data) {
  return data && typeof data.fundrazrAligned === 'boolean' && typeof data.title === 'string' && data.title.trim() && typeof data.purpose === 'string' &&
    typeof data.cashAppEnabled === 'boolean' &&
    (data.goalCents === null || (Number.isSafeInteger(data.goalCents) && data.goalCents > 0)) &&
    (data.raisedCents === null || (Number.isSafeInteger(data.raisedCents) && data.raisedCents >= 0))
}

function useGoal() {
  const [goal, setGoal] = useState(initialGoal)
  useEffect(() => {
    const controller = new AbortController()
    async function refresh() {
      try {
        const response = await fetch(base + 'support/goal.json', { cache: 'no-cache', signal: controller.signal })
        if (!response.ok) return
        const data = await response.json()
        if (!controller.signal.aborted && validGoal(data)) setGoal(data)
      } catch { /* Keep the last published total if the connection drops. */ }
    }
    refresh()
    const timer = window.setInterval(refresh, 60_000)
    return () => { window.clearInterval(timer); controller.abort() }
  }, [])
  return goal
}

function Goal({ goal }) {
  const hasGoal = goal.goalCents !== null
  const hasTotal = goal.raisedCents !== null
  const pct = hasGoal && hasTotal ? Math.min(100, (goal.raisedCents / goal.goalCents) * 100) : 0
  const reached = hasGoal && hasTotal && pct >= 100;
  const updated = /^\d{4}-\d{2}-\d{2}$/.test(goal.updated || '') ? goal.updated : null
  return (
    <article className={styles.goal} aria-labelledby="goal-title">
      <div className={styles.goalTop}>
        <p className={styles.eyebrow}>Keeping People Navigated</p>
        <span className={styles.spark} aria-hidden="true"><FaStar /></span>
      </div>
      <h2 id="goal-title">{goal.title}</h2>
      <p>{goal.purpose}</p>
      <div className={styles.tally} aria-live="polite">
        <strong>{hasTotal ? amount(goal.raisedCents) + ' raised' : goal.fundrazrReviewPending ? 'Awaiting review' : 'First tally pending'}</strong>
        <span>{hasGoal ? amount(goal.goalCents) + ' goal' : 'Goal amount coming soon'}</span>
      </div>
      <div className={styles.track} data-reached={reached ? "true" : undefined} role={hasGoal && hasTotal ? 'progressbar' : undefined}
        aria-hidden={hasGoal && hasTotal ? undefined : true}
        aria-label="Campaign progress" aria-valuenow={hasGoal && hasTotal ? Math.floor(pct) : undefined}
        aria-valuetext={hasGoal && hasTotal ? amount(goal.raisedCents) + ' of ' + amount(goal.goalCents) : undefined}>
        <span className={styles.fill} style={{ width: pct + '%' }} />
        {[20, 50].map(marker => <i key={marker} style={{ left: marker + '%' }} aria-hidden="true" />)}
      </div>
      <p className={styles.progressNote}>{reached ? 'Goal reached! Thank you for getting us here. ' : ''}{!goal.fundrazrAligned || goal.fundrazrReviewPending ? 'I’ll post a progress total once the fundraiser is ready.' : 'I update the total after checking contributions.'}{updated && <> Last updated <time dateTime={updated}>{updated}</time>.</>}</p>
    </article>
  )
}

function Support() {
  const { theme, toggleTheme } = useTheme()
  const [notice, setNotice] = useState('')
  const goal = useGoal()
  const canContribute = goal.fundrazrAligned === true && goal.fundrazrOpen === true && goal.fundrazrReviewPending === false

  async function copy(text, success) {
    try { await navigator.clipboard.writeText(text); setNotice(success) }
    catch { setNotice('Couldn’t copy automatically. You can copy the address from your browser or select the Cash App name.') }
  }
  async function share() {
    if (!navigator.share) return copy(canonical, 'Support page link copied.')
    try { await navigator.share({ title: 'Support Jeremiah’s work', url: canonical }); setNotice('') }
    catch (error) { if (error.name !== 'AbortError') await copy(canonical, 'Support page link copied.') }
  }

  return (
    <>
      <Navbar theme={theme} toggleTheme={toggleTheme} supportPage />
      <main className={styles.main}>
        <section className={styles.intro} aria-labelledby="support-title">
          <p className={styles.eyebrow}>Independent projects · Jeremiah McDowell</p>
          <h1 id="support-title">Help support my work<span>.</span></h1>
          <p>I build tools to help people solve real problems. If my work has helped you, or you want to see what I build next, you can chip in or share it with someone.</p>
        </section>
        <section className={styles.campaign} aria-label="Campaign and ways to support">
          <Goal goal={goal} />
          <article className={styles.pay} aria-labelledby="pay-title">
            <h2 id="pay-title"><FaHeart aria-hidden="true" /> Chip in</h2>
            {goal.fundrazrAligned && <div>
              <p>{goal.fundrazrReviewPending ? 'The fundraiser isn’t accepting contributions yet. You can preview the campaign while it’s under review.' : canContribute ? `Contribute to my ${amount(goal.goalCents)} campaign through FundRazr.` : 'Read the campaign story on FundRazr.'}</p>
              <a href={canContribute ? fundrazrCheckout : fundrazr} className={styles.cta}>{canContribute ? 'Contribute on FundRazr' : 'View the FundRazr campaign'} <FaArrowRight aria-hidden="true" size={12} /></a>
            </div>}
            {goal.cashAppEnabled && <section className={styles.cashOption} aria-labelledby="cash-app-title">
              <h3 id="cash-app-title">Personal gifts via Cash App</h3>
              <p className={styles.cashNote}>Gifts go directly to me and are separate from the FundRazr total.</p>
              <div className={styles.payment}>
                <a href={cashApp} className={styles.qr} aria-label="Open Cash App for $ogkpnworld"><img src={cashQr} width="112" height="112" alt="Cash App QR code" /></a>
                <div>
                  <p>Scan with your phone or open Cash App. Check the recipient before sending.</p>
                  <a href={cashApp} className={styles.cta}>Open Cash App <FaArrowRight aria-hidden="true" size={12} /></a>
                  <button type="button" className={styles.quiet} onClick={() => copy('$ogkpnworld', 'Cash App name copied.')}><FaRegCopy aria-hidden="true" /> $ogkpnworld</button>
                </div>
              </div>
            </section>}
          </article>
        </section>
        <section className={styles.projects} aria-labelledby="projects-title">
          <div className={styles.projectsTop}>
            <div><h2 id="projects-title">Support without spending</h2>
            <p>Try a project, send it to a friend, or <a href={base + '#contact'}>tell me what could be better</a>.</p></div>
            <button type="button" className={styles.quiet} onClick={share}><FaShareAlt aria-hidden="true" /> Share this page</button>
          </div>
          <ul className={styles.grid}>
            {projects.map(({ name, purpose, link }) => (
              <li key={name}><a className={styles.card} href={link}><h3>{name} <FaArrowRight aria-hidden="true" size={13} /></h3><p>{purpose}</p></a></li>
            ))}
          </ul>
        </section>
        <p className={styles.srOnly} role="status">{notice}</p>
        {notice && <p className={styles.notice} aria-hidden="true">{notice}</p>}
        <aside className={styles.note}>Looking to hire me? <a href={base + '#services'}>See my services</a>.</aside>
      </main>
      <Footer verifiedLinksOnly />
    </>
  )
}

createRoot(document.getElementById('root')).render(<React.StrictMode><Support /></React.StrictMode>)
