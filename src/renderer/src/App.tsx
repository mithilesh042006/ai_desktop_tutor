import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import type { SessionRow } from './lib/db'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import Workspace from './components/Workspace'

export interface ActiveLesson {
  session: SessionRow
  question: string
  allowScreenshots: boolean
  readAloud: boolean
}

export default function App() {
  const [auth, setAuth] = useState<Session | null | undefined>(undefined)
  const [active, setActive] = useState<ActiveLesson | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setAuth(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setAuth(session))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!auth) {
      setActive(null)
      window.tutor.overlay.update(null)
    }
  }, [auth])

  if (auth === undefined) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-500">Loading…</div>
  }
  if (!auth) return <Login />
  if (active) return <Workspace lesson={active} onExit={() => setActive(null)} />
  return <Dashboard user={auth.user} onStart={setActive} />
}
