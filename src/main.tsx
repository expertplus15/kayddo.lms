import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth/AuthProvider'
import { client } from './config/client'
import { I18nProvider } from './i18n/I18nProvider'
import './index.css'

// Couche client : couleur d'accent de l'établissement.
document.documentElement.style.setProperty('--accent', client.accent)
document.title = `${client.shortName} · LMS`

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
)
