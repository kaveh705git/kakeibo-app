import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function Login() {
  const [view, setView] = useState('login') // login, signup, forgot
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('') // استیت جدید برای نام
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setMessage('خطا: ' + error.message)
    setLoading(false)
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    
    // ارسال نام در متادیتای کاربر
    const { error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        data: {
          full_name: fullName,
        }
      }
    })

    if (error) {
      setMessage('خطا: ' + error.message)
    } else {
      setMessage('ثبت‌نام موفقیت‌آمیز بود! حالا می‌توانید وارد شوید.')
      setView('login')
    }
    setLoading(false)
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://kakeibo.kaveh1.ir/reset-password',
    })

    if (error) {
      setMessage('خطا: ' + error.message)
    } else {
      setMessage('ما ایمیلی حاوی لینک بازیابی رمز برای شما ارسال کردیم. لطفاً صندوق ورودی خود را بررسی کنید.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">

                {/* لوگو و نام برند */}
        <div className="flex flex-col items-center mb-6">
          <img 
            src="/logo.png" 
            alt="لوگو" 
            className="w-24 h-24 object-contain mb-2" 
          />
          <p className="text-sm text-gray-500 font-medium">ساخته شده توسط کاوه</p>
        </div>
        
        {/* --- حالت ورود --- */}
        {view === 'login' && (
          <>
            <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">مدیریت مالی شخصی</h1>
            <p className="text-center text-gray-500 mb-8">ورود به حساب کاربری</p>
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="you@example.com" dir="ltr" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رمز عبور</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="••••••••" dir="ltr" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50">
                {loading ? 'لطفاً صبر کنید...' : 'ورود'}
              </button>
            </form>
            <div className="mt-6 flex flex-col items-center gap-3">
              <button type="button" onClick={() => { setView('signup'); setMessage(''); }} className="text-blue-600 hover:text-blue-800 text-sm font-medium">حساب کاربری ندارید؟ ثبت‌نام کنید</button>
              <button type="button" onClick={() => { setView('forgot'); setMessage(''); }} className="text-gray-500 hover:text-gray-700 text-sm">رمز عبور را فراموش کرده‌اید؟</button>
            </div>
          </>
        )}

        {/* --- حالت ثبت‌نام --- */}
        {view === 'signup' && (
          <>
            <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">مدیریت مالی شخصی</h1>
            <p className="text-center text-gray-500 mb-8">ساخت حساب کاربری جدید</p>
            <form onSubmit={handleSignUp} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نام و نام خانوادگی</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="مثلاً کاوه عبدی" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="you@example.com" dir="ltr" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رمز عبور</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="••••••••" dir="ltr" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50">
                {loading ? 'لطفاً صبر کنید...' : 'ثبت‌نام'}
              </button>
            </form>
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setView('login')} className="text-blue-600 hover:text-blue-800 text-sm font-medium">حساب کاربری دارید؟ وارد شوید</button>
            </div>
          </>
        )}

        {/* --- حالت فراموشی رمز --- */}
        {view === 'forgot' && (
          <>
            <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">بازیابی رمز عبور</h1>
            <p className="text-center text-gray-500 mb-8">ایمیل خود را وارد کنید تا لینک بازیابی برایتان ارسال شود.</p>
            <form onSubmit={handleForgotPassword} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="you@example.com" dir="ltr" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gray-800 hover:bg-gray-900 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50">
                {loading ? 'در حال ارسال...' : 'ارسال لینک بازیابی'}
              </button>
            </form>
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setView('login')} className="text-gray-500 hover:text-gray-700 text-sm">بازگشت به صفحه ورود</button>
            </div>
          </>
        )}

        {/* نمایش پیام‌ها */}
        {message && (
          <div className={`mt-5 p-3 rounded-lg text-center text-sm ${message.includes('خطا') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}

      </div>
    </div>
  )
}