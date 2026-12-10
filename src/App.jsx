import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import ResetPassword from './components/ResetPassword'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isResetting, setIsResetting] = useState(false) // استیت جدید برای صفحه بازیابی

  useEffect(() => {
    // چک کردن اینکه آیا کاربر از قبل لاگین کرده است یا نه
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // گوش دادن به تغییرات لاگین و رویداد بازیابی رمز
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsResetting(true) // اگر لینک بازیابی کلیک شد، صفحه بازیابی را نشان بده
      }
      setSession(session)
    })

    // چک کردن اینکه آیا در URL فعلی، پارامترهای مربوط به بازیابی وجود دارد یا نه
    const hash = window.location.hash
    if (hash.includes('type=recovery')) {
      setIsResetting(true)
    }

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">در حال بارگذاری...</div>
  }

  // اگر در حال بازیابی رمز هستیم، صفحه مربوطه را نشان بده
  if (isResetting) {
    return <ResetPassword onFinish={() => setIsResetting(false)} />
  }

  // اگر لاگین بود، داشبورد، وگرنه صفحه لاگین
  return session ? <Dashboard session={session} /> : <Login />
}

export default App