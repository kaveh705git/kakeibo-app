import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Login from './components/Login'
import Dashboard from './components/Dashboard'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // چک کردن اینکه آیا کاربر از قبل لاگین کرده است یا نه
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // گوش دادن به تغییرات لاگین
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">در حال بارگذاری...</div>
  }

  // اگر لاگین بود، داشبورد، وگرنه صفحه لاگین
  return session ? <Dashboard session={session} /> : <Login />
}

export default App