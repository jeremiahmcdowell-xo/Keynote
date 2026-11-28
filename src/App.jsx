import { Editor } from './Editor'
import useTheme from './useTheme'
import CursorGlow from './components/CursorGlow'
import Navbar from './components/Navbar'
import Home from './components/Home'
import About from './components/About'
import Vision from './components/Vision'
import Certifications from './components/Certifications'
import Projects from './components/Projects'
import Services from './components/Services'
import Contact from './components/Contact'
import Footer from './components/Footer'

export default function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <Editor>
      <CursorGlow />
      <Navbar theme={theme} toggleTheme={toggleTheme} />
      <main style={{ position: 'relative', zIndex: 1 }}>
        <Home />
        <About />
        <Vision />
        <Projects />
        <Services />
        <Certifications />
        <Contact />
      </main>
      <Footer verifiedLinksOnly />
    </Editor>
  )
}
