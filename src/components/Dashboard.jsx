import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts'
import { toJalaali, toGregorian } from 'jalaali-js'
import Account from './Account'

const months = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
]

const GoalCardContent = ({ 
  isEditingGoal, setIsEditingGoal, 
  savingGoal, goalInput, handleGoalInputChange, 
  handleSaveGoal, goalProgress, monthlySummary, 
  goalRemaining, onDeleteGoal 
}) => (
  <div className="bg-white rounded-2xl shadow-md p-6">
    <div className="flex justify-between items-center mb-4">
      <h2 className="text-lg font-bold text-gray-800">هدف پس‌انداز این ماه</h2>
      {!isEditingGoal && (
        <div className="flex gap-3 items-center">
          {savingGoal > 0 && (
            <button onClick={onDeleteGoal} className="text-xs text-red-500 hover:text-red-700">
              حذف
            </button>
          )}
          <button onClick={() => { setIsEditingGoal(true) }} className="text-xs text-blue-600 hover:text-blue-800">
            {savingGoal > 0 ? 'ویرایش' : 'تعیین هدف'}
          </button>
        </div>
      )}
    </div>
    
    {isEditingGoal ? (
      <div className="flex flex-col gap-2">
        <input 
          type="text" 
          value={goalInput} 
          onChange={handleGoalInputChange} 
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-left" 
          placeholder="مثلاً ۵,۰۰۰,۰۰۰" 
          dir="ltr" 
        />
        <div className="flex gap-2">
          <button onClick={handleSaveGoal} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition">ذخیره</button>
          <button onClick={() => setIsEditingGoal(false)} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm transition">لغو</button>
        </div>
      </div>
    ) : savingGoal > 0 ? (
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-600">پیشرفت</span>
          <span className="font-bold text-blue-600">{goalProgress.toFixed(0)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4 mb-3">
          <div className="bg-blue-600 h-4 rounded-full transition-all duration-500" style={{ width: `${goalProgress}%` }}></div>
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>پس‌انداز فعلی: {monthlySummary.saving.toLocaleString('fa-IR')} تومان</span>
          <span>هدف: {savingGoal.toLocaleString('fa-IR')} تومان</span>
        </div>
        {goalProgress >= 100 ? (
          <p className="mt-2 text-xs text-green-600 font-bold">🎉 تبریک! به هدف پس‌انداز این ماه رسیدی!</p>
        ) : (
          <p className="mt-2 text-xs text-gray-500">برای رسیدن به هدف، {goalRemaining.toLocaleString('fa-IR')} تومان دیگر نیاز داری.</p>
        )}
      </div>
    ) : (
      <p className="text-sm text-gray-500">هنوز هدفی برای این ماه تعیین نکرده‌اید.</p>
    )}
  </div>
)

export default function Dashboard({ session }) {
  const [amount, setAmount] = useState('')
  const [type, setType] = useState('expense')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [jalaliYear, setJalaliYear] = useState(1403)
  const [jalaliMonth, setJalaliMonth] = useState(9)
  const [jalaliDay, setJalaliDay] = useState(1)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const [transactions, setTransactions] = useState([])
  const [fetching, setFetching] = useState(true)

  const [categories, setCategories] = useState([])
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryColor, setNewCategoryColor] = useState('#3b82f6')

  const [selectedMonth, setSelectedMonth] = useState(9)
  const [selectedYear, setSelectedYear] = useState(1403)
  const [displayedMonth, setDisplayedMonth] = useState(9)
  const [displayedYear, setDisplayedYear] = useState(1403)
  
  const [chartData, setChartData] = useState([])
  const [monthlySummary, setMonthlySummary] = useState({ income: 0, expense: 0, saving: 0 })
  const [yearlyChartData, setYearlyChartData] = useState([])

  const [savingGoal, setSavingGoal] = useState(0)
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState('')

  const [editingTxId, setEditingTxId] = useState(null)
  const [editAmount, setEditAmount] = useState('')
  const [editType, setEditType] = useState('expense')
  const [editCategory, setEditCategory] = useState('')
  const [editDescription, setEditDescription] = useState('')

  const [activeTab, setActiveTab] = useState('form')
  const [showAccount, setShowAccount] = useState(false)
    const [showSupportModal, setShowSupportModal] = useState(false)

  const jalaliToGregorianDate = (jy, jm, jd) => {
    const g = toGregorian(jy, jm, jd)
    return new Date(g.gy, g.gm - 1, g.gd)
  }

  const formatNumber = (value) => {
    const cleanValue = value.toString().replace(/[^0-9۰-۹]/g, '')
    if (cleanValue === '') return ''
    let englishValue = ''
    for (let i = 0; i < cleanValue.length; i++) {
        const char = cleanValue[i];
        const persianIndex = '۰۱۲۳۴۵۶۷۸۹'.indexOf(char);
        englishValue += (persianIndex !== -1) ? persianIndex.toString() : char;
    }
    return Number(englishValue).toLocaleString('fa-IR')
  }

  const getEnglishNumber = (str) => {
    if (!str) return 0;
    let englishStr = '';
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      const persianIndex = '۰۱۲۳۴۵۶۷۸۹'.indexOf(char);
      if (persianIndex !== -1) {
        englishStr += persianIndex.toString();
      } else if (char >= '0' && char <= '9') {
        englishStr += char;
      }
    }
    if (englishStr === '') return 0;
    return parseInt(englishStr, 10);
  }

  const fetchCategories = async () => {
    const { data, error } = await supabase.from('categories').select('*')
    if (error) return
    if (data.length === 0) {
      const defaultCategories = [
        { user_id: session.user.id, name: 'بقا (ضروری)', color: '#ef4444', type: 'expense' },
        { user_id: session.user.id, name: 'اختیاری', color: '#f59e0b', type: 'expense' },
        { user_id: session.user.id, name: 'فرهنگ', color: '#3b82f6', type: 'expense' },
        { user_id: session.user.id, name: 'اضافی', color: '#8b5cf6', type: 'expense' },
      ]
      const { error: insertError } = await supabase.from('categories').insert(defaultCategories)
      if (!insertError) {
        const { data: newData } = await supabase.from('categories').select('*')
        if (newData) {
          setCategories(newData)
          if (newData.length > 0) setCategory(newData[0].name)
        }
      }
    } else {
      setCategories(data)
      if (!category) setCategory(data[0].name)
    }
  }

  const fetchTransactions = async () => {
    setFetching(true)
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      console.error('خطا:', error)
    } else {
      setTransactions(data)
      calculateYearlyData(data)
    }
    setFetching(false)
  }

  const fetchSavingGoal = async () => {
    const { data, error } = await supabase
      .from('savings_goals')
      .select('target_amount')
      .eq('user_id', session.user.id)
      .eq('year', displayedYear)
      .eq('month', displayedMonth)
      .maybeSingle()

    if (!error && data) {
      setSavingGoal(Number(data.target_amount))
    } else {
      setSavingGoal(0)
    }
  }

  const getFilteredData = () => {
    return transactions.filter(tx => {
      const d = new Date(tx.transaction_date)
      const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate())
      return j.jy === displayedYear && j.jm === displayedMonth
    })
  }

  const filteredTransactions = getFilteredData()

  const calculateFinancials = () => {
    if (filteredTransactions.length === 0) {
      setMonthlySummary({ income: 0, expense: 0, saving: 0 })
      setChartData([])
      return
    }
    let monthIncome = 0
    let monthExpense = 0
    const totals = {}
    filteredTransactions.forEach(tx => {
      if (tx.type === 'income') {
        monthIncome += Number(tx.amount)
      } else {
        monthExpense += Number(tx.amount)
        totals[tx.category] = (totals[tx.category] || 0) + Number(tx.amount)
      }
    })
    setMonthlySummary({
      income: monthIncome,
      expense: monthExpense,
      saving: monthIncome - monthExpense
    })
    const dataForChart = Object.keys(totals).map(catName => {
      const cat = categories.find(c => c.name === catName)
      return {
        name: catName,
        value: totals[catName],
        color: cat ? cat.color : '#9ca3af'
      }
    }).filter(item => item.value > 0)
    setChartData(dataForChart)
  }

  const calculateYearlyData = (allTransactions) => {
    const yearlyTotals = {}
    allTransactions.forEach(tx => {
      const d = new Date(tx.transaction_date)
      const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate())
      if (!yearlyTotals[j.jy]) {
        yearlyTotals[j.jy] = Array.from({ length: 12 }, () => ({ income: 0, expense: 0 }))
      }
      const monthIndex = j.jm - 1
      if (tx.type === 'income') {
        yearlyTotals[j.jy][monthIndex].income += Number(tx.amount)
      } else {
        yearlyTotals[j.jy][monthIndex].expense += Number(tx.amount)
      }
    })
    const finalData = []
    const targetYear = displayedYear
    const monthsData = yearlyTotals[targetYear] || Array.from({ length: 12 }, () => ({ income: 0, expense: 0 }))
    months.forEach((monthName, index) => {
      finalData.push({
        name: monthName,
        income: monthsData[index].income,
        expense: monthsData[index].expense,
      })
    })
    setYearlyChartData(finalData)
  }

  useEffect(() => {
    fetchCategories()
    fetchTransactions()
    const today = new Date()
    const j = toJalaali(today.getFullYear(), today.getMonth() + 1, today.getDate())
    setJalaliYear(j.jy)
    setJalaliMonth(j.jm)
    setJalaliDay(j.jd)
    setSelectedYear(j.jy)
    setSelectedMonth(j.jm)
    setDisplayedYear(j.jy)
    setDisplayedMonth(j.jm)
  }, [])

  useEffect(() => {
    calculateFinancials()
    calculateYearlyData(transactions)
    fetchSavingGoal()
  }, [displayedMonth, displayedYear, transactions, categories])

  const handleApplyFilter = () => {
    setDisplayedMonth(selectedMonth)
    setDisplayedYear(selectedYear)
  }

  const handleAmountChange = (e) => {
    setAmount(formatNumber(e.target.value))
  }

  const handleGoalInputChange = (e) => {
    setGoalInput(formatNumber(e.target.value))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    const finalAmount = getEnglishNumber(amount)
    if (finalAmount <= 0) {
      setMessage('لطفاً یک مبلغ معتبر وارد کنید.')
      setLoading(false)
      return
    }
    const gregorianDate = jalaliToGregorianDate(jalaliYear, jalaliMonth, jalaliDay)
    const year = gregorianDate.getFullYear()
    const month = String(gregorianDate.getMonth() + 1).padStart(2, '0')
    const day = String(gregorianDate.getDate()).padStart(2, '0')
    const dbDate = `${year}-${month}-${day}`
    const { error } = await supabase.from('transactions').insert([{
      user_id: session.user.id,
      amount: finalAmount,
      type: type,
      category: type === 'expense' ? category : 'extra',
      description: description,
      transaction_date: dbDate,
    }])
    if (error) setMessage('خطا: ' + error.message)
    else {
      setMessage('تراکنش با موفقیت ثبت شد! ✅')
      setAmount('')
      setDescription('')
      fetchTransactions()
    }
    setLoading(false)
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    if (!newCategoryName.trim()) return
    const { error } = await supabase.from('categories').insert([{
      user_id: session.user.id,
      name: newCategoryName.trim(),
      color: newCategoryColor,
      type: 'expense'
    }])
    if (error) alert('خطا: ' + error.message)
    else {
      setNewCategoryName('')
      setShowCategoryModal(false)
      fetchCategories()
    }
  }

  const handleSaveGoal = async () => {
    const targetAmount = getEnglishNumber(goalInput)
    if (targetAmount <= 0) {
      alert('لطفاً یک مبلغ معتبر وارد کنید.')
      return
    }
    const { error } = await supabase.from('savings_goals').upsert({
      user_id: session.user.id,
      year: displayedYear,
      month: displayedMonth,
      target_amount: targetAmount
    }, { onConflict: 'user_id, year, month' })
    if (error) alert('خطا: ' + error.message)
    else {
      setSavingGoal(targetAmount)
      setIsEditingGoal(false)
    }
  }

  const handleDeleteGoal = async () => {
    if (window.confirm('آیا از حذف هدف پس‌انداز این ماه مطمئن هستید؟')) {
      const { error } = await supabase
        .from('savings_goals')
        .delete()
        .eq('user_id', session.user.id)
        .eq('year', displayedYear)
        .eq('month', displayedMonth)

      if (error) {
        alert('خطا در حذف هدف: ' + error.message)
      } else {
        setSavingGoal(0)
        setIsEditingGoal(false)
      }
    }
  }

  const startEdit = (tx) => {
    setEditingTxId(tx.id)
    setEditAmount(Number(tx.amount).toLocaleString('fa-IR'))
    setEditType(tx.type)
    setEditCategory(tx.category)
    setEditDescription(tx.description || '')
  }

  const handleEditAmountChange = (e) => {
    setEditAmount(formatNumber(e.target.value))
  }

  const saveEdit = async () => {
    const finalAmount = getEnglishNumber(editAmount)
    if (finalAmount <= 0) return alert('مبلغ نامعتبر')
    const { error } = await supabase.from('transactions').update({
      amount: finalAmount,
      type: editType,
      category: editType === 'expense' ? editCategory : 'extra',
      description: editDescription,
    }).eq('id', editingTxId)
    if (error) alert('خطا: ' + error.message)
    else {
      setEditingTxId(null)
      fetchTransactions()
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('مطمئنید؟')) {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) alert('خطا: ' + error.message)
      else fetchTransactions()
    }
  }

  const handleBackup = async () => {
    const dataStr = JSON.stringify(transactions, null, 2)
    const fileName = `backup-${session.user.id}-${Date.now()}.json`
    
    const { error } = await supabase.storage
      .from('backups')
      .upload(fileName, dataStr, { contentType: 'application/json' })

    if (error) {
      alert('خطا در آپلود فایل: ' + error.message)
      return
    }

    const { data: urlData } = supabase.storage
      .from('backups')
      .getPublicUrl(fileName)

    const downloadUrl = urlData.publicUrl + '?download'

    if (window.Median && window.Median.share && window.Median.share.downloadFile) {
      window.Median.share.downloadFile({
        url: downloadUrl,
        filename: `kakeibo-backup-${new Date().toISOString().split('T')[0]}.json`,
        open: true
      });
    } else {
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `kakeibo-backup-${new Date().toISOString().split('T')[0]}.json`
      link.click()
    }
  }

  const handleRestore = (event) => {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result)
        if (!Array.isArray(data)) return alert('فایل نامعتبر')
        if (window.confirm(`بازیابی ${data.length} تراکنش؟`)) {
          setLoading(true)
          const transactionsToInsert = data.map(tx => ({
            user_id: session.user.id,
            amount: Number(tx.amount),
            type: tx.type,
            category: tx.category,
            description: tx.description,
            transaction_date: tx.transaction_date,
          }))
          const { error } = await supabase.from('transactions').insert(transactionsToInsert)
          if (error) alert('خطا: ' + error.message)
          else {
            alert('بازیابی شد!')
            fetchTransactions()
          }
          setLoading(false)
        }
      } catch (err) { alert('خطا در خواندن فایل') }
    }
    reader.readAsText(file)
    event.target.value = null
  }

  const handleLogout = async () => await supabase.auth.signOut()

  const getCategoryColor = (catName) => {
    const cat = categories.find(c => c.name === catName)
    return cat ? cat.color : '#9ca3af'
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    return new Date(dateString).toLocaleDateString('fa-IR')
  }

  const goalProgress = savingGoal > 0 ? Math.min(100, Math.max(0, (monthlySummary.saving / savingGoal) * 100)) : 0
  const goalRemaining = Math.max(0, savingGoal - monthlySummary.saving)
  const userName = session?.user?.user_metadata?.full_name || session?.user?.email?.split('@')[0] || 'کاربر'

  if (showAccount) {
    return <Account 
      session={session} 
      onLogout={handleLogout} 
      handleBackup={handleBackup} 
      handleRestore={handleRestore} 
      onBack={() => setShowAccount(false)} 
      setActiveTab={setActiveTab}
      setShowAccount={setShowAccount}
    />
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-24 md:pb-8 pt-8 px-4">
      <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-4 bg-white p-3 rounded-xl shadow-sm">
          <h1 className="text-lg font-bold text-gray-800">داشبورد مالی {userName ? `- ${userName}` : ''}</h1>
          
          {/* دکمه پشتیبانی */}
                    <button 
            onClick={() => setShowSupportModal(true)}
            className="flex items-center justify-center w-9 h-9 rounded-full bg-green-50 text-green-600 hover:bg-green-100 transition shadow-sm"
            title="پشتیبانی"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          
          <div className={`${activeTab === 'form' ? 'block' : 'hidden'} md:block bg-white rounded-2xl shadow-md p-6`}>
            <h2 className="text-lg font-bold text-gray-800 mb-4">ثبت تراکنش جدید</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-2">
                <button type="button" onClick={() => setType('expense')} className={`flex-1 py-2 rounded-lg font-medium transition ${type === 'expense' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>هزینه</button>
                <button type="button" onClick={() => setType('income')} className={`flex-1 py-2 rounded-lg font-medium transition ${type === 'income' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>درآمد</button>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">مبلغ</label>
                <input type="text" value={amount} onChange={handleAmountChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-left" placeholder="مثلاً ۵۰,۰۰۰" dir="ltr" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ</label>
                <div className="flex flex-row gap-2 items-center">
                  <select value={jalaliDay} onChange={(e) => setJalaliDay(parseInt(e.target.value))} className="w-1/3 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={jalaliMonth} onChange={(e) => setJalaliMonth(parseInt(e.target.value))} className="w-1/3 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                  <select value={jalaliYear} onChange={(e) => setJalaliYear(parseInt(e.target.value))} className="w-1/3 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    {Array.from({ length: 50 }, (_, i) => 1400 + i).map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>

              {type === 'expense' && (
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-gray-700">دسته کاکیبو</label>
                    <button type="button" onClick={() => setShowCategoryModal(true)} className="text-xs text-blue-600 hover:text-blue-800">+ افزودن دسته جدید</button>
                  </div>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {categories.filter(c => c.type === 'expense').map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات (اختیاری)</label>
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="مثلاً خرید نان" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50">{loading ? 'در حال ثبت...' : 'ثبت تراکنش'}</button>
            </form>
            {message && <div className="mt-4 p-3 bg-gray-50 rounded-lg text-center text-sm text-gray-700">{message}</div>}
          </div>

          <div className={`${activeTab === 'report' ? 'block' : 'hidden'} md:block space-y-6`}>
            <div className="bg-white p-4 rounded-xl shadow-sm">
              <div className="flex flex-col gap-3">
                <span className="font-bold text-gray-700 text-sm">مشاهده گزارش برای:</span>
                <div className="flex flex-row gap-2 items-center">
                  <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="w-1/3 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                  <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="w-1/3 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    {Array.from({ length: 50 }, (_, i) => 1400 + i).map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <button onClick={handleApplyFilter} className="w-1/3 bg-gray-800 hover:bg-gray-900 text-white px-2 py-2 rounded-lg font-medium transition text-sm whitespace-nowrap">نمایش</button>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-2xl shadow-md p-4">
              <h2 className="text-lg font-bold text-gray-800 mb-4">خلاصه وضعیت</h2>
              <div className="grid grid-cols-1 gap-3">
                <div className="flex justify-between items-center bg-green-50 p-3 rounded-lg">
                  <span className="text-green-700 font-medium text-sm">کل درآمد</span>
                  <span className="text-green-700 font-bold text-sm">{monthlySummary.income.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className="flex justify-between items-center bg-red-50 p-3 rounded-lg">
                  <span className="text-red-700 font-medium text-sm">کل هزینه</span>
                  <span className="text-red-700 font-bold text-sm">{monthlySummary.expense.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className={`flex justify-between items-center p-3 rounded-lg ${monthlySummary.saving >= 0 ? 'bg-blue-50' : 'bg-orange-50'}`}>
                  <span className={`font-medium text-sm ${monthlySummary.saving >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>پس‌انداز</span>
                  <span className={`font-bold text-sm ${monthlySummary.saving >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>{monthlySummary.saving.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-2xl shadow-md p-6 hidden md:block">
              <GoalCardContent 
                isEditingGoal={isEditingGoal} 
                setIsEditingGoal={setIsEditingGoal} 
                savingGoal={savingGoal} 
                goalInput={goalInput} 
                handleGoalInputChange={handleGoalInputChange} 
                handleSaveGoal={handleSaveGoal} 
                goalProgress={goalProgress} 
                monthlySummary={monthlySummary} 
                goalRemaining={goalRemaining} 
                onDeleteGoal={handleDeleteGoal}
              />
            </div>
            <div className="bg-white rounded-2xl shadow-md p-6 flex flex-col">
              <h2 className="text-lg font-bold text-gray-800 mb-4">گزارش هزینه‌ها</h2>
              {chartData.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-gray-500 text-center py-8 text-sm">هنوز هزینه‌ای ثبت نکرده‌اید.</div>
              ) : (
                <div className="flex-1 flex items-center justify-center" style={{ direction: 'ltr' }}>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={chartData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                        {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                      </Pie>
                      <Tooltip formatter={(value) => Number(value).toLocaleString('fa-IR') + ' تومان'} />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
            <div className="bg-white rounded-2xl shadow-md p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4">روند سالانه (سال {displayedYear})</h2>
              <div style={{ direction: 'ltr' }}>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={yearlyChartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(value) => Number(value).toLocaleString('fa-IR') + ' تومان'} />
                    <Legend />
                    <Line type="monotone" dataKey="income" stroke="#10b981" name="درآمد" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="expense" stroke="#ef4444" name="هزینه" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className={`${activeTab === 'transactions' ? 'block' : 'hidden'} md:block bg-white p-4 rounded-xl shadow-sm -mt-6 mb-4`}>
          <div className="flex flex-col gap-3">
            <span className="font-bold text-gray-700 text-sm">مشاهده تراکنش‌های:</span>
            <div className="flex flex-row gap-2 items-center">
              <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="w-1/3 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="w-1/3 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                {Array.from({ length: 50 }, (_, i) => 1400 + i).map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <button onClick={handleApplyFilter} className="w-1/3 bg-gray-800 hover:bg-gray-900 text-white px-2 py-2 rounded-lg font-medium transition text-sm whitespace-nowrap">نمایش</button>
            </div>
          </div>
        </div>

        <div className={`${activeTab === 'transactions' ? 'block' : 'hidden'} md:block bg-white rounded-2xl shadow-md p-6`}>
          <h2 className="text-lg font-bold text-gray-800 mb-4">تراکنش‌های {months[displayedMonth - 1]} {displayedYear}</h2>
          {fetching ? (
            <p className="text-center text-gray-500">در حال بارگذاری لیست...</p>
          ) : filteredTransactions.length === 0 ? (
            <p className="text-center text-gray-500">برای این ماه تراکنشی ثبت نکرده‌اید.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {filteredTransactions.map((tx) => (
                <li key={tx.id} className="py-3">
                  {editingTxId === tx.id ? (
                    <div className="bg-gray-50 p-4 rounded-lg flex flex-col gap-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select value={editType} onChange={(e) => setEditType(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                          <option value="expense">هزینه</option>
                          <option value="income">درآمد</option>
                        </select>
                        <input type="text" value={editAmount} onChange={handleEditAmountChange} className="w-full px-3 py-2 border rounded-lg text-sm text-left" placeholder="مبلغ" dir="ltr" />
                        {editType === 'expense' && (
                          <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                            {categories.filter(c => c.type === 'expense').map(c => (
                              <option key={c.id} value={c.name}>{c.name}</option>
                            ))}
                          </select>
                        )}
                      </div>
                      <input type="text" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="توضیحات" />
                      <div className="flex gap-2 justify-end">
                        <button onClick={saveEdit} className="flex-1 sm:flex-none bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm transition">ذخیره</button>
                        <button onClick={() => setEditingTxId(null)} className="flex-1 sm:flex-none bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-2 rounded-lg text-sm transition">لغو</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div className="flex-1 w-full sm:w-auto">
                        <p className="font-medium text-gray-800 text-sm">{tx.description || 'بدون توضیحات'}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getCategoryColor(tx.category) }}></span>
                          <p className="text-xs text-gray-500">{tx.type === 'expense' ? tx.category : 'درآمد'} • {formatDate(tx.transaction_date)}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between w-full sm:w-auto gap-2 mt-2 sm:mt-0">
                        <div className="flex items-center gap-2">
                          <button onClick={() => startEdit(tx)} className="text-blue-500 hover:text-blue-700 p-1" title="ویرایش">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button onClick={() => handleDelete(tx.id)} className="text-red-500 hover:text-red-700 p-1" title="حذف">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>

                        <div dir="ltr" className={`font-bold flex items-center text-sm ${tx.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}>
                          {tx.type === 'expense' ? '-' : '+'}{Number(tx.amount).toLocaleString('fa-IR')} تومان
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={`${activeTab === 'goal' ? 'block' : 'hidden'} md:hidden`}>
          <GoalCardContent 
            isEditingGoal={isEditingGoal} 
            setIsEditingGoal={setIsEditingGoal} 
            savingGoal={savingGoal} 
            goalInput={goalInput} 
            handleGoalInputChange={handleGoalInputChange} 
            handleSaveGoal={handleSaveGoal} 
            goalProgress={goalProgress} 
            monthlySummary={monthlySummary} 
            goalRemaining={goalRemaining} 
            onDeleteGoal={handleDeleteGoal}
          />
        </div>
      </div>

      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-4">افزودن دسته جدید</h3>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نام دسته</label>
                <input type="text" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} required className="w-full px-4 py-2 border rounded-lg" placeholder="مثلاً سفر" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رنگ</label>
                <input type="color" value={newCategoryColor} onChange={(e) => setNewCategoryColor(e.target.value)} className="w-full h-10 p-1 border rounded-lg cursor-pointer" />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">ذخیره</button>
                <button type="button" onClick={() => setShowCategoryModal(false)} className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm">لغو</button>
              </div>
            </form>
          </div>
        </div>
      )}

          {/* پاپ‌آپ پشتیبانی */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center relative">
            <button 
              onClick={() => setShowSupportModal(false)} 
              className="absolute top-3 left-3 text-gray-400 hover:text-gray-600"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <h3 className="text-lg font-bold text-gray-800 mb-6 mt-2">ارتباط با پشتیبانی</h3>
            <p className="text-sm text-gray-500 mb-6">از کدام پیام‌رسان استفاده می‌کنید؟</p>
            
            <div className="flex flex-col gap-3">
              <a 
                href="https://wa.me/989182716632" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full bg-green-500 hover:bg-green-600 text-white font-medium py-3 rounded-xl transition"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                واتساپ
              </a>
              <a 
                href="https://ble.ir/kaveh_6632" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-3 rounded-xl transition"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                بله
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden p-4">
        <div className="bg-white/30 backdrop-blur-lg border border-white/50 rounded-2xl shadow-lg flex justify-around items-center p-2">
          <button onClick={() => setActiveTab('form')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl ${activeTab === 'form' ? 'bg-white/60 text-blue-600' : 'text-gray-600'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            <span className="text-[10px] font-bold">ثبت</span>
          </button>
          <button onClick={() => setActiveTab('report')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl ${activeTab === 'report' ? 'bg-white/60 text-blue-600' : 'text-gray-600'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>
            <span className="text-[10px] font-bold">گزارش</span>
          </button>
          <button onClick={() => setActiveTab('transactions')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl ${activeTab === 'transactions' ? 'bg-white/60 text-blue-600' : 'text-gray-600'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
            <span className="text-[10px] font-bold">تراکنش‌ها</span>
          </button>
          <button onClick={() => setActiveTab('goal')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl ${activeTab === 'goal' ? 'bg-white/60 text-blue-600' : 'text-gray-600'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span className="text-[10px] font-bold">هدف</span>
          </button>
          <button onClick={() => setShowAccount(true)} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl text-gray-600`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            <span className="text-[10px] font-bold">حساب</span>
          </button>
        </div>
      </div>
    </div>
  )
}