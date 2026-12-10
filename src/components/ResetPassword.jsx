import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function ResetPassword({ onFinish }) {
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    // آپدیت رمز عبور کاربر فعلی
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })

    if (error) {
      setMessage('خطا: ' + error.message)
    } else {
      setMessage('رمز عبور با موفقیت تغییر کرد! در حال انتقال به داشبورد...')
      // بعد از ۲ ثانیه کاربر را به داشبورد ببر
      setTimeout(() => {
        onFinish()
      }, 2000)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-2xl font-bold text-center text-gray-800 mb-2">
          تعیین رمز عبور جدید
        </h1>
        <p className="text-center text-gray-500 mb-8">
          لطفاً رمز عبور جدید خود را وارد کنید.
        </p>

        <form onSubmit={handleUpdatePassword} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              رمز عبور جدید
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
          >
            {loading ? 'در حال ذخیره...' : 'ذخیره رمز جدید'}
          </button>
        </form>

        {message && (
          <div className={`mt-5 p-3 rounded-lg text-center text-sm ${message.includes('خطا') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}
      </div>
    </div>
  )
}