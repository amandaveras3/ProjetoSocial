import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import AccessibilityPanel from './Accessibility'
import './index.css'
import './accessibility.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AccessibilityPanel />
    <div id="questio-content" tabIndex={-1}><App /></div>
  </React.StrictMode>
)
