import { FaArrowRight } from 'react-icons/fa'
import styles from './Services.module.css'

const services = [
  ['Web Design & Development', 'Launch a new website or make your existing one easier to use, including WordPress refreshes.'],
  ['Graphic Design & Branding', 'Create logos, event graphics, and visuals for your site or social channels.'],
  ['Custom Web Apps & Tools', 'Build a dashboard, internal tool, or custom app around how you work.'],
  ['Integrations & Automation', 'Connect the tools you already use and cut down on repetitive work.'],
  ['Tech Consulting & Troubleshooting', 'Get a second opinion on your setup or help untangling a specific problem.'],
]

export default function Services() {
  return (
    <section className={styles.section} id="services" aria-labelledby="services-title">
      <div className="section-inner">
        <p className={styles.kicker}>Services</p>
        <h2 id="services-title" className={styles.title}>How I can help</h2>
        <p className={styles.intro}>Tell me what you’re trying to make easier. I’ll follow up about what I can build, how long it could take, and what it would cost.</p>
        <ul className={styles.grid}>
          {services.map(([title, description]) => (
            <li key={title} className={styles.card}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
        <a className={styles.cta} href="#contact">
          Request a Quote <FaArrowRight size={13} aria-hidden="true" />
        </a>
        <p className={styles.note}>Use the contact form below. No account required.</p>
      </div>
    </section>
  )
}
