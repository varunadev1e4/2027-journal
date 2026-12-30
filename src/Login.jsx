import { useState } from 'react'
import { supabase } from './supabase'

// Sign in only. Accounts are created in the Supabase dashboard.
export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function signIn(e) {
    e.preventDefault()
    setBusy(true); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setMsg(error.message)
    setBusy(false)
  }

  return (
    <form className="card login" onSubmit={signIn}>
      <h1>My Daybook</h1>
      <input type="email" placeholder="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" placeholder="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="primary" disabled={busy}>Sign in</button>
      {msg && <p>{msg}</p>}
    </form>
  )
}
