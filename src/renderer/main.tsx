import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './i18n'
import { App } from './App'
import { initTheme } from './store/ui.store'
import { setLanguage } from './i18n'

initTheme()
const savedLang = (localStorage.getItem('vault.lang') as 'ar' | 'en') ?? 'ar'
setLanguage(savedLang)

const root = document.getElementById('root')
if (!root) throw new Error('root not found')
createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)