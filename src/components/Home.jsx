import { Copy } from '../Editor'
import { motion } from 'framer-motion'
import { FaArrowDown, FaArrowRight, FaCodeBranch, FaLayerGroup, FaServer } from 'react-icons/fa'
import styles from './Home.module.css'
import { activeWork } from '../work'
import portrait from '../assets/jeremiah-portrait.jpg'

const projectIcons = { creative: FaLayerGroup, infra: FaServer, open: FaCodeBranch }
const activityDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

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
            <div className={styles.featuredHeader}>
              <h2 id="featured-work">Active projects</h2>
              <span>Latest first</span>
            </div>
            <ol className={styles.featuredGrid}>
              {activeWork.map(project => {
                const Icon = projectIcons[project.style]
                return (
                  <li key={project.name}>
                    <a href={project.url} className={styles.featuredCard} data-project-tone={project.style}>
                      <span className={styles.projectIcon}><Icon size={18} aria-hidden="true" /></span>
                      <span className={styles.projectDetail}>
                        <time dateTime={project.activityDate}>{activityDate.format(new Date(project.activityDate))}</time>
                        <strong>{project.name}</strong>
                        <span className={styles.featuredCategory}>{project.category}</span>
                        <span className={styles.cardDescription}>{project.description}</span>
                      </span>
                      <span className={styles.projectGo}><FaArrowRight size={12} aria-hidden="true" /></span>
                    </a>
                  </li>
                )
              })}
            </ol>
            <a href="#about" className={styles.aboutLink}>Meet the builder <FaArrowDown size={12} aria-hidden="true" /></a>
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
