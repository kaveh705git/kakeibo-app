import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts'
import { toJalaali, toGregorian } from 'jalaali-js'

const months = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
]

const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const englishNumbers = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

// کامپوننت جداگانه برای کارت هدف (برای جلوگیری از بسته شدن کیبورد)
const GoalCardContent = ({ 
  isEditingGoal, setIsEditingGoal, 
  savingGoal, goalInput, handleGoalInputChange, 
  handleSaveGoal, goalProgress, monthlySummary, 
  goalRemaining 
}) => (
  <>
    <div className="flex justify-between items-center mb-4">
      <h2 className="text-lg font-bold text-gray-800">هدف پس‌انداز این ماه</h2>
      {!isEditingGoal && (
        <button onClick={() => { setIsEditingGoal(true) }} className="text-xs text-blue-600 hover:text-blue-800">
          {savingGoal > 0 ? 'ویرایش' : 'تعیین هدف'}
        </button>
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
  </>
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
  const [showGoalSheet, setShowGoalSheet] = useState(false)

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
    const { data, error } = await supabase
      .from('categories')
      .select('*')
    
    if (error) {
      console.error('خطا در گرفتن دسته‌ها:', error)
      return
    }

    // اگر کاربر هیچ دسته‌ای نداشت، ۴ دسته پیش‌فرض کاکیبو را برایش بساز
    if (data.length === 0) {
      const defaultCategories = [
        { user_id: session.user.id, name: 'بقا (ضروری)', color: '#ef4444', type: 'expense' },
        { user_id: session.user.id, name: 'اختیاری', color: '#f59e0b', type: 'expense' },
        { user_id: session.user.id, name: 'فرهنگ', color: '#3b82f6', type: 'expense' },
        { user_id: session.user.id, name: 'اضافی', color: '#8b5cf6', type: 'expense' },
      ]
      
      const { error: insertError } = await supabase.from('categories').insert(defaultCategories)
      
      if (insertError) {
        console.error('خطا در ساخت دسته‌های پیش‌فرض:', insertError)
      } else {
        // بعد از ساخت، دوباره لیست را بگیر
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
      console.error('خطا در گرفتن اطلاعات:', error)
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

    if (error) {
      console.error('خطا در گرفتن هدف:', error)
    } else if (data) {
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
    const formatted = formatNumber(e.target.value)
    setAmount(formatted)
  }

  const handleGoalInputChange = (e) => {
    const formatted = formatNumber(e.target.value)
    setGoalInput(formatted)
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

    const { error } = await supabase.from('transactions').insert([
      {
        user_id: session.user.id,
        amount: finalAmount,
        type: type,
        category: type === 'expense' ? category : 'extra',
        description: description,
        transaction_date: dbDate,
      },
    ])

    if (error) {
      setMessage('خطا: ' + error.message)
    } else {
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

    const { error } = await supabase.from('categories').insert([
      {
        user_id: session.user.id,
        name: newCategoryName.trim(),
        color: newCategoryColor,
        type: 'expense'
      }
    ])

    if (error) {
      alert('خطا در ساخت دسته: ' + error.message)
    } else {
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

    const { error } = await supabase
      .from('savings_goals')
      .upsert({
        user_id: session.user.id,
        year: displayedYear,
        month: displayedMonth,
        target_amount: targetAmount
      }, { onConflict: 'user_id, year, month' })

    if (error) {
      alert('خطا در ذخیره هدف: ' + error.message)
    } else {
      setSavingGoal(targetAmount)
      setIsEditingGoal(false)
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
    const formatted = formatNumber(e.target.value)
    setEditAmount(formatted)
  }

  const saveEdit = async () => {
    const finalAmount = getEnglishNumber(editAmount)
    if (finalAmount <= 0) {
      alert('لطفاً یک مبلغ معتبر وارد کنید.')
      return
    }

    const { error } = await supabase
      .from('transactions')
      .update({
        amount: finalAmount,
        type: editType,
        category: editType === 'expense' ? editCategory : 'extra',
        description: editDescription,
      })
      .eq('id', editingTxId)

    if (error) {
      alert('خطا در ویرایش: ' + error.message)
    } else {
      setEditingTxId(null)
      fetchTransactions()
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('آیا از حذف این تراکنش مطمئن هستید؟')) {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) {
        alert('خطا در حذف: ' + error.message)
      } else {
        fetchTransactions()
      }
    }
  }

    const handleBackup = () => {
    const dataStr = JSON.stringify(transactions, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })

    // بررسی اینکه آیا در محیط اپلیکیشن Median هستیم یا نه
    if (window.Median && window.Median.share && window.Median.share.downloadFile) {
      // تبدیل Blob به Base64 برای ارسال به اپلیکیشن
      const reader = new FileReader();
      reader.onload = function() {
        const base64data = reader.result;
        window.Median.share.downloadFile({
          url: base64data,
          filename: `kakeibo-backup-${new Date().toISOString().split('T')[0]}.json`,
          open: true // این گزینه باعث می‌شود بلافاصله بعد از دانلود باز شود
        });
      };
      reader.readAsDataURL(blob);
    } else {
      // کد قبلی برای مرورگر (وقتی در وب‌سایت معمولی هستیم)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `kakeibo-backup-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }

  const handleRestore = (event) => {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result)
        if (!Array.isArray(data)) {
          alert('فایل نامعتبر است. باید یک آرایه از تراکنش‌ها باشد.')
          return
        }

        if (window.confirm(`آیا از بازیابی ${data.length} تراکنش مطمئن هستید؟`)) {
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

          if (error) {
            alert('خطا در بازیابی: ' + error.message)
          } else {
            alert('بازیابی با موفقیت انجام شد!')
            fetchTransactions()
          }
          setLoading(false)
        }
      } catch (err) {
        alert('خطا در خواندن فایل: ' + err.message)
      }
    }
    reader.readAsText(file)
    event.target.value = null
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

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

  return (
    <div className="min-h-screen bg-gray-100 pb-24 md:pb-8 pt-8 px-4">
      <div className="max-w-4xl mx-auto">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 bg-white p-4 rounded-xl shadow-sm">
          <h1 className="text-xl font-bold text-gray-800">
            داشبورد مالی {userName ? `- ${userName}` : ''}
          </h1>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button onClick={handleBackup} className="flex-1 sm:flex-none text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-2 rounded-lg transition">دانلود بکاپ</button>
            <label className="flex-1 sm:flex-none text-sm bg-green-50 text-green-600 hover:bg-green-100 px-3 py-2 rounded-lg transition text-center cursor-pointer">
              بازیابی بکاپ
              <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
            </label>
            <button onClick={handleLogout} className="flex-1 sm:flex-none text-sm bg-red-50 text-red-600 hover:bg-red-100 px-3 py-2 rounded-lg transition">خروج</button>
          </div>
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
                <div className="flex flex-col sm:flex-row gap-2">
                  <select value={jalaliDay} onChange={(e) => setJalaliDay(parseInt(e.target.value))} className="w-full sm:flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={jalaliMonth} onChange={(e) => setJalaliMonth(parseInt(e.target.value))} className="w-full sm:flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                  <select value={jalaliYear} onChange={(e) => setJalaliYear(parseInt(e.target.value))} className="w-full sm:flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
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
                <div className="flex flex-col sm:flex-row gap-2">
                  <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                  <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
                    {Array.from({ length: 50 }, (_, i) => 1400 + i).map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <button onClick={handleApplyFilter} className="w-full sm:w-auto bg-gray-800 hover:bg-gray-900 text-white px-4 py-2 rounded-lg font-medium transition whitespace-nowrap">نمایش گزارش</button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-6">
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
              />
            </div>

            <div className="bg-white rounded-2xl shadow-md p-6 flex flex-col">
              <h2 className="text-lg font-bold text-gray-800 mb-4">گزارش هزینه‌ها</h2>
              {chartData.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-gray-500 text-center py-8 text-sm">هنوز هزینه‌ای در این ماه ثبت نکرده‌اید.</div>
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
      </div>

      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-4">افزودن دسته‌بندی جدید</h3>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نام دسته</label>
                <input type="text" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="مثلاً سفر" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رنگ دسته</label>
                <input type="color" value={newCategoryColor} onChange={(e) => setNewCategoryColor(e.target.value)} className="w-full h-10 p-1 border border-gray-300 rounded-lg cursor-pointer" />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition">ذخیره</button>
                <button type="button" onClick={() => setShowCategoryModal(false)} className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-2 rounded-lg text-sm transition">لغو</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* منوی کشویی از پایین (Bottom Sheet) برای هدف پس‌انداز */}
      {showGoalSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-t-2xl w-full max-w-md p-6 animate-slide-up relative">
            <button onClick={() => setShowGoalSheet(false)} className="absolute top-3 left-3 text-gray-400 hover:text-gray-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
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
            />
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden p-4">
        <div className="bg-white/30 backdrop-blur-lg border border-white/50 rounded-2xl shadow-lg flex justify-around items-center p-2">
          
          <button onClick={() => setActiveTab('form')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all ${activeTab === 'form' ? 'bg-white/60 text-blue-600' : 'text-gray-600 hover:bg-white/40'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            <span className="text-[10px] font-bold">ثبت</span>
          </button>

          <button onClick={() => setActiveTab('report')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all ${activeTab === 'report' ? 'bg-white/60 text-blue-600' : 'text-gray-600 hover:bg-white/40'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>
            <span className="text-[10px] font-bold">گزارش</span>
          </button>

          <button onClick={() => setActiveTab('transactions')} className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all ${activeTab === 'transactions' ? 'bg-white/60 text-blue-600' : 'text-gray-600 hover:bg-white/40'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
            <span className="text-[10px] font-bold">تراکنش‌ها</span>
          </button>

          <button onClick={() => setShowGoalSheet(true)} className="flex flex-col items-center justify-center w-14 h-14 rounded-xl text-gray-600 hover:bg-white/40 transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span className="text-[10px] font-bold">هدف</span>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  )
}