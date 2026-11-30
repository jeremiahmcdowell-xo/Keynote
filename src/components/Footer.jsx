import styles from './Footer.module.css'
import { socialLinks } from './socialLinks'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`section-inner ${styles.inner}`}>
        <div className={styles.left}>
          <span className={styles.logo}><span className={styles.at}>@</span>jeremiahmcdowell</span>
          <span className={styles.copy}>
            © {new Date().getFullYear()} Jeremiah J. McDowell. All rights reserved.
          </span>
        </div>
        <div className={styles.socials}>
          {socialLinks.map(s => (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className={styles.socialBtn} aria-label={s.label}>
              {s.icon}
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}
