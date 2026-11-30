import { Copy } from '../Editor'
import { motion } from 'framer-motion'
import { FaArrowRight } from 'react-icons/fa'
import styles from './Home.module.css'
import { papercliped, websites } from '../work'
import portrait from '../assets/jeremiah-portrait.jpg'

export default function Home() {
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <section className={styles.section} id="home">
      <div className={`section-inner ${styles.inner}`}>
        <motion.div
          className={styles.content}
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
        >
          <motion.div
            className={styles.badge}
            variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } } }}
          >
            <span className={styles.pulse} />
            Developer & designer
          </motion.div>

          <motion.h1
            className={styles.heading}
            variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } } }}
          >
            <Copy field="home.intro" label="first headline line">{"I'm Jeremiah."}</Copy><br />
            <span className={styles.accent}><Copy field="home.accent" label="accent headline line">{"I build tools"}</Copy></span><br />
            <Copy field="home.titleEnd" label="last headline line">{"for real problems."}</Copy>
          </motion.h1>

          <motion.p
            className={styles.sub}
            variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } } }}
          ><Copy field="home.summary" label="Home introduction">{"Keeping People Navigated is why I build. I’m Jeremiah McDowell, a self-taught developer and designer. I turn problems I see around me into tools people can actually use."}</Copy></motion.p>

          <motion.div
            className={styles.actions}
            variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } } }}
          >
            <button className={styles.btnPrimary} onClick={() => scrollTo('projects')}>
              See my work <FaArrowRight size={12} />
            </button>
            <a
              href="#services"
              className={styles.btnGhost}
            >
              Explore services
            </a>
          </motion.div>
          <section className={styles.featured} aria-labelledby="featured-work">
            <h2 id="featured-work">What I’m building</h2>
            <div className={styles.featuredGrid}>
              {[{ ...papercliped, url: papercliped.html_url, category: 'Open source · GitHub' }, ...websites].map(project => (
                <a key={project.name} href={project.url} className={styles.featuredCard}>
                  <span className={styles.featuredCategory}>{project.category}</span>
                  <strong>{project.name} <FaArrowRight size={11} aria-hidden="true" /></strong>
                  <span>{project.description}</span>
                </a>
              ))}
            </div>
            <a href="#about" className={styles.aboutLink}>More about me <span aria-hidden="true">↓</span></a>
          </section>
        </motion.div>

        <motion.figure
          className={styles.portrait}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        >
          <img
            src={portrait}
            alt="Portrait of Jeremiah McDowell"
            width="1115"
            height="1411"
            fetchPriority="high"
            decoding="async"
          />
        </motion.figure>
      </div>
    </section>
  )
}
