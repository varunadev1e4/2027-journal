import { useState } from 'react'
import { supabase } from './supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function go(isNew) {
    setBusy(true); setMsg('')
    const creds = { email, password }
    const { data, error } = isNew
      ? await supabase.auth.signUp({ ...creds, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword(creds)
    if (error) setMsg(error.message)
    else if (isNew && !data.session) setMsg('Check your email to confirm, then sign in.')
    setBusy(false)
  }

  return (
    <form className="card login" onSubmit={(e) => { e.preventDefault(); go(false) }}>
      <h1>My Journal</h1>
      <input type="email" placeholder="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" placeholder="Password (6+ characters)" autoComplete="current-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="primary" disabled={busy}>Sign in</button>
      <button type="button" disabled={busy} onClick={(e) => e.target.form.reportValidity() && go(true)}>Create account</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
