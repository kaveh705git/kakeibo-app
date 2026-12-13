import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function Account({ 
  session, 
  onLogout, 
  handleBackup, 
  handleRestore, 
  onBack,
  setActiveTab,
  setShowAccount
}) {
  const [fullName, setFullName] = useState(session?.user?.user_metadata?.full_name || '')
  const [newPassword, setNewPassword] = useState('')
  const [loadingName, setLoadingName] = useState(false)
  const [loadingPassword, setLoadingPassword] = useState(false)
  const [messageName, setMessageName] = useState('')
  const [messagePassword, setMessagePassword] = useState('')

  const userEmail = session?.user?.email || ''

  const handleUpdateName = async (e) => {
    e.preventDefault()
    setLoadingName(true)
    setMessageName('')
    
    const { error } = await supabase.auth.updateUser({
      data: { full_name: fullName }
    })

    if (error) {
      setMessageName('خطا: ' + error.message)
    } else {
      setMessageName('نام با موفقیت تغییر کرد! ✅')
    }
    setLoadingName(false)
  }

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setLoadingPassword(true)
    setMessagePassword('')
    
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })

    if (error) {
      setMessagePassword('خطا: ' + error.message)
    } else {
      setMessagePassword('رمز عبور با موفقیت تغییر کرد! ✅')
      setNewPassword('')
    }
    setLoadingPassword(false)
  }

  // تابع برای بازگشت به تب مورد نظر
  const goToTab = (tab) => {
    setActiveTab(tab)
    setShowAccount(false)
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-24 pt-8 px-4">
      <div className="max-w-md mx-auto space-y-6">
        
        {/* کارت اطلاعات حساب */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h1 className="text-xl font-bold text-gray-800 mb-6">حساب کاربری</h1>
          
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل</label>
              <div className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-800" dir="ltr">{userEmail}</div>
            </div>
          </div>

          <hr className="my-6" />

          {/* تغییر نام */}
          <form onSubmit={handleUpdateName} className="space-y-4 mb-6">
            <h2 className="text-lg font-bold text-gray-800">تغییر نام و نام خانوادگی</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">نام جدید</label>
              <input 
                type="text" 
                value={fullName} 
                onChange={(e) => setFullName(e.target.value)} 
                required 
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                placeholder="مثلاً کاوه عبدی" 
              />
            </div>
            <button 
              type="submit" 
              disabled={loadingName} 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
            >
              {loadingName ? 'در حال ذخیره...' : 'ذخیره نام'}
            </button>
            {messageName && <div className={`p-3 rounded-lg text-center text-sm ${messageName.includes('خطا') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>{messageName}</div>}
          </form>

          <hr className="my-6" />

          {/* تغییر رمز */}
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <h2 className="text-lg font-bold text-gray-800">تغییر رمز عبور</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">رمز عبور جدید</label>
              <input 
                type="password" 
                value={newPassword} 
                onChange={(e) => setNewPassword(e.target.value)} 
                required 
                minLength={6}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                placeholder="••••••••" 
                dir="ltr"
              />
            </div>
            <button 
              type="submit" 
              disabled={loadingPassword} 
              className="w-full bg-gray-800 hover:bg-gray-900 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
            >
              {loadingPassword ? 'در حال ذخیره...' : 'ذخیره رمز جدید'}
            </button>
            {messagePassword && <div className={`p-3 rounded-lg text-center text-sm ${messagePassword.includes('خطا') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>{messagePassword}</div>}
          </form>
        </div>

        {/* کارت بکاپ */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">مدیریت بکاپ</h2>
          <div className="space-y-3">
            <button 
              onClick={handleBackup} 
              className="w-full text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 px-4 py-3 rounded-lg transition font-medium"
            >
              دانلود بکاپ
            </button>
            <label className="w-full text-sm bg-green-50 text-green-600 hover:bg-green-100 px-4 py-3 rounded-lg transition text-center cursor-pointer font-medium block">
              بازیابی بکاپ
              <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
            </label>
          </div>
        </div>

        {/* دکمه خروج */}
        <button 
          onClick={onLogout} 
          className="w-full bg-red-50 text-red-600 hover:bg-red-100 px-4 py-3 rounded-lg transition font-medium"
        >
          خروج از حساب کاربری
        </button>

      </div>

      {/* منوی شیشه‌ای پایین صفحه */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden p-4">
        <div className="bg-white/30 backdrop-blur-lg border border-white/50 rounded-2xl shadow-lg flex justify-around items-center p-2">
          <button onClick={() => goToTab('form')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl text-gray-600`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            <span className="text-[10px] font-bold">ثبت</span>
          </button>
          <button onClick={() => goToTab('report')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl text-gray-600`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>
            <span className="text-[10px] font-bold">گزارش</span>
          </button>
          <button onClick={() => goToTab('transactions')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl text-gray-600`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
            <span className="text-[10px] font-bold">تراکنش‌ها</span>
          </button>
          <button onClick={() => goToTab('goal')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl text-gray-600`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span className="text-[10px] font-bold">هدف</span>
          </button>
          <button onClick={() => setShowAccount(true)} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-white/60 text-blue-600`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            <span className="text-[10px] font-bold">حساب</span>
          </button>
        </div>
      </div>
    </div>
  )
}