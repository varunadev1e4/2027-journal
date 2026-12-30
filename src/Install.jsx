import { useEffect, useState } from 'react'

// Catch the browser's install event early, before React has loaded the screen
let saved = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); saved = e; window.dispatchEvent(new Event('can-install'))
})

export default function Install() {
  const [prompt, setPrompt] = useState(saved)
  const [installed, setInstalled] = useState(
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)

  useEffect(() => {
    const ready = () => setPrompt(saved)
    const done = () => setInstalled(true)
    window.addEventListener('can-install', ready)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('can-install', ready); window.removeEventListener('appinstalled', done) }
  }, [])

  if (installed) return null
  if (prompt) return (
    <button className="primary install" onClick={async () => { await prompt.prompt(); saved = null; setPrompt(null) }}>
      Install app
    </button>
  )
  if (/iphone|ipad|ipod/i.test(navigator.userAgent))
    return <p className="hint">To install: open in Safari, tap Share, then "Add to Home Screen".</p>
  return null
}
