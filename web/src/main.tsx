import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import L from 'leaflet'
;((window as unknown as { L: typeof L }).L = L)
import 'leaflet-draw/dist/leaflet.draw.js'
import './styles/main.scss'
import 'leaflet/dist/leaflet.css'
import 'leaflet-draw/dist/leaflet.draw.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
