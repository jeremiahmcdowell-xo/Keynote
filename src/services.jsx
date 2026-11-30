import { createRoot } from 'react-dom/client'
import Navbar from './components/Navbar'
import Services from './components/Services'
import Footer from './components/Footer'
import useTheme from './useTheme'
import './index.css'

function ServicesPage() {
  const { theme, toggleTheme } = useTheme()
  return (
    <>
      <Navbar theme={theme} toggleTheme={toggleTheme} servicesPage />
      <main style={{ position: 'relative', zIndex: 1 }}><Services standalone /></main>
      <Footer verifiedLinksOnly />
    </>
  )
}

createRoot(document.getElementById('root')).render(<ServicesPage />)
