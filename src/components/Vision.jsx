import { Copy } from '../Editor'
import { motion } from 'framer-motion'
import { FaGlobe, FaLock, FaUsers, FaLightbulb } from 'react-icons/fa'
import styles from './Vision.module.css'

const pillars = [
  { icon: <FaLightbulb size={18} />, title: 'Start with the problem', body: 'Listen to people doing the work before deciding what to build.' },
  { icon: <FaGlobe size={18} />, title: 'Make the next step clear', body: 'A useful tool should help people find their way, not make them learn another system first.' },
  { icon: <FaUsers size={18} />, title: 'Build with people', body: 'Put it in someone’s hands, pay attention to what trips them up, and make it better.' },
  { icon: <FaLock size={18} />, title: 'Share what helps', body: 'I value open source because it lets people learn from and build on each other’s work. It’s one way to make tools more useful, not the whole mission.' },
]

export default function Vision() {
  return (
    <section className={styles.section} id="vision">
      <div className="section-inner">
        <motion.div
          className={styles.label}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
        >
          Vision
        </motion.div>

        <div className={styles.top}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className={styles.title}><Copy field="vision.title" label="Vision headline">{"Keeping People\nNavigated"}</Copy></h2>
            <p className={styles.subtitle}><Copy field="vision.summary" label="Vision introduction">{"To me, that means giving people tools to solve problems for themselves. A good product makes it easier to see what’s going on, decide what to do, and take the next step."}</Copy></p>
          </motion.div>

          <motion.div
            className={styles.manifesto}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <p><Copy field="vision.quote" label="Vision quote">{"I want people to spend less time figuring out the tool and more time doing what they came to do."}</Copy></p>
            <span className={styles.sig}><Copy field="vision.signature" label="quote attribution">{"Jeremiah McDowell"}</Copy></span>
          </motion.div>
        </div>

        <motion.div
          className={styles.pillars}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        >
          {pillars.map(p => (
            <motion.div
              key={p.title}
              className={styles.pillar}
              variants={{
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } }
              }}
              whileHover={{ y: -4 }}
            >
              <div className={styles.pillarIcon}>{p.icon}</div>
              <h3 className={styles.pillarTitle}>{p.title}</h3>
              <p className={styles.pillarBody}>{p.body}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
