import { Copy } from '../Editor'
import { motion } from 'framer-motion'
import { FaCode, FaPalette, FaRocket, FaHeart } from 'react-icons/fa'
import styles from './About.module.css'
import portrait from '../assets/jeremiah-portrait.jpg'
import { FaBriefcase, FaArrowRight } from 'react-icons/fa'

const traits = [
  { icon: <FaCode size={15} />, label: 'Developer', desc: 'Full-stack with React, Node.js and TypeScript' },
  { icon: <FaPalette size={15} />, label: 'Designer', desc: 'Make the next step feel obvious' },
  { icon: <FaRocket size={15} />, label: 'Builder', desc: 'Build, listen, and make it better' },
  { icon: <FaHeart size={15} />, label: 'Open when it helps', desc: 'Share what others can learn from or build on' },
]

export default function About() {
  return (
    <section className={styles.section} id="about">
      <div className="section-inner">
        <motion.div
          className={styles.label}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
        >
          About Me
        </motion.div>

        <div className={styles.mobileBio}>
          <img src={portrait} alt="Portrait of Jeremiah McDowell" width="72" height="72" loading="lazy" decoding="async" />
          <div><strong>Jeremiah McDowell</strong><span>Developer &amp; designer</span></div>
        </div>
        <div className={styles.grid}>
          <motion.div
            className={styles.left}
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className={styles.title}><Copy field="about.title" label="About headline">{"I start with a real problem."}</Copy></h2>
            <p className={styles.body}><Copy field="about.paragraph1" label="About paragraph 1">{"I taught myself to code because I wanted to understand how software gets made. Once I could build things, I started noticing how often the people around me worked around tools that weren’t made for them."}</Copy></p>
            <p className={styles.body}><Copy field="about.paragraph2" label="About paragraph 2">{"Some of my first ideas came from problems my dad ran into. That’s still how I like to work: ask what’s getting in the way, build something people can try, and improve it once I see how they use it."}</Copy></p>
            <p className={styles.body}><Copy field="about.paragraph3" label="About paragraph 3">{"KpnSolute is the name for the collection of products I’m building. This site is about me, why I build, and what I’m learning as I go."}</Copy></p>

            <div className={styles.quick}>
              <div className={styles.quickItem}>
                <span className={styles.quickLabel}>Age</span>
                <span className={styles.quickVal}><Copy field="about.age" label="age">{"16"}</Copy></span>
              </div>
              <div className={styles.quickDivider} />
              <div className={styles.quickItem}>
                <span className={styles.quickLabel}>Status</span>
                <span className={styles.quickVal}><Copy field="about.status" label="status">{"High School"}</Copy></span>
              </div>
              <div className={styles.quickDivider} />
              <div className={styles.quickItem}>
                <span className={styles.quickLabel}>Based in</span>
                <span className={styles.quickVal}><Copy field="about.location" label="location">{"USA"}</Copy></span>
              </div>
            </div>
          </motion.div>

          <motion.div
            className={styles.right}
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            {traits.map((t, i) => (
              <motion.div
                key={t.label}
                className={styles.traitCard}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.07, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
              >
                <div className={styles.traitIcon}>{t.icon}</div>
                <div>
                  <div className={styles.traitLabel}>{t.label}</div>
                  <div className={styles.traitDesc}>{t.desc}</div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
        <aside className={styles.mobileSupport} id="why-support" aria-labelledby="why-support-title">
          <h3 id="why-support-title">Why support my work?</h3>
          <p>Support gives me more time to build and test these tools, and to make them better for the people who use them.</p>
          <div className={styles.bioActions}>
            <a href={import.meta.env.BASE_URL + 'support/'}><FaHeart size={13} aria-hidden="true" /> Support my work</a>
            <a href={import.meta.env.BASE_URL + 'services/'}><FaBriefcase size={13} aria-hidden="true" /> Services <FaArrowRight size={11} aria-hidden="true" /></a>
          </div>
        </aside>
      </div>
    </section>
  )
}
