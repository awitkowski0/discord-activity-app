import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { DiscordProvider } from './context/DiscordContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <DiscordProvider>
            <App />
        </DiscordProvider>
    </React.StrictMode>,
)
