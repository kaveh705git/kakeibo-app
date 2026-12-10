import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false) // حالت بین ورود و ثبت‌نام
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  // تابع اصلی برای ورود یا ثبت‌نام
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    let error;
    if (isSignUp) {
      // ثبت‌نام
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      })
      error = signUpError
    } else {
      // ورود
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      error = signInError
    }

    if (error) {
      setMessage('خطا: ' + error.message)
    } else {
      if (isSignUp) {
        setMessage('ثبت‌نام موفقیت‌آمیز بود! حالا می‌توانید وارد شوید.')
        setIsSignUp(false) // برگشت به حالت ورود
      }
      // در حالت ورود، سیستم به صورت خودکار به داشبورد می‌رود
    }
    setLoading(false)
  }

  // تابع جدید برای فراموشی رمز عبور
  const handleForgotPassword = async () => {
    if (!email) {
      setMessage('لطفاً ابتدا ایمیل خود را در کادر بالا وارد کنید.')
      return
    }
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://kakeibo.kaveh1.ir/reset-password',
    })

    if (error) {
      setMessage('خطا: ' + error.message)
    } else {
      setMessage('لینک بازیابی به ایمیل شما ارسال شد. صندوق ورودی خود را بررسی کنید.')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
          مدیریت مالی شخصی
        </h1>
        <p className="text-center text-gray-500 mb-8">
          {isSignUp ? 'ساخت حساب کاربری جدید' : 'ورود به حساب کاربری'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ایمیل
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="you@example.com"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              رمز عبور
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="••••••••"
              dir="ltr"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
          >
            {loading ? 'لطفاً صبر کنید...' : (isSignUp ? 'ثبت‌نام' : 'ورود')}
          </button>
        </form>

        {message && (
          <div className={`mt-5 p-3 rounded-lg text-center text-sm ${message.includes('خطا') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            onClick={() => {
              setIsSignUp(!isSignUp)
              setMessage('')
            }}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            {isSignUp 
              ? 'حساب کاربری دارید؟ وارد شوید' 
              : 'حساب کاربری ندارید؟ ثبت‌نام کنید'}
          </button>

          <button
            onClick={handleForgotPassword}
            disabled={loading}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            رمز عبور را فراموش کرده‌اید؟
          </button>
        </div>
      </div>
    </div>
  )
}