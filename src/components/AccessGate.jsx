import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

// Front-door check: is this signed-in account granted this app on access.imetrobert.com?
// The database already hides the data (every table checks has_app_access), but without this an
// account with no grant would see an empty app instead of a clear "no access" screen.
export default function AccessGate({ session, app, title, children }) {
  const [state, setState] = useState('checking') // checking | ok | denied | error
  const uid = session?.user?.id

  const check = () => {
    setState('checking')
    supabase.rpc('has_app_access', { app_name: app }).then(({ data, error }) => {
      if (error) setState('error')
      else setState(data === true ? 'ok' : 'denied')
    })
  }
  useEffect(() => { if (uid) check() }, [uid])

  if (!session) return children
  if (state === 'ok') return children
  if (state === 'checking') return <div className="loading-screen"><div className="spinner" /></div>

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>{title}</h1>
        {state === 'denied' ? (
          <p className="muted">
            You are signed in as <strong>{session.user.email}</strong>, but this account has not been given access
            to this app. Ask the administrator to grant it on access.imetrobert.com, or sign out and use another account.
          </p>
        ) : (
          <p className="muted">Could not check your access right now. Check your connection and try again.</p>
        )}
        {state === 'error' && <button type="button" onClick={check} style={{ marginRight: 8 }}>Try again</button>}
        <button type="button" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    </div>
  )
}
