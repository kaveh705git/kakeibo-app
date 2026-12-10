import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const months = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
]

export default function Dashboard({ session }) {
  const [amount, setAmount] = useState('')
  const [type, setType] = useState('expense')
  const [category, setCategory] = useState('survival')
  const [description, setDescription] = useState('')
  
  const [jalaliYear, setJalaliYear] = useState(1403)
  const [jalaliMonth, setJalaliMonth] = useState(9)
  const [jalaliDay, setJalaliDay] = useState(1)
  
  // وضعیت برای ویرایش
  const [editingId, setEditingId] = useState(null)

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const [transactions, setTransactions] = useState([])
  const [fetching, setFetching] = useState(true)
  const [chartData, setChartData] = useState([])
  const [monthlySummary, setMonthlySummary] = useState({ income: 0, expense: 0, saving: 0 })

  const jalaliToGregorian = (jy, jm, jd) => {
    let gy = jy <= 979 ? 621 : 1600
    jy = jy <= 979 ? jy : jy - 979
    let jm2 = jm - 1
    let jd2 = jd - 1
    let j_day_no = 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4)
    for (let i = 0; i < jm - 1; i++) {
      j_day_no += [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29][i]
    }
    j_day_no += jd - 1
    let g_day_no = 365 * (gy - 1) + Math.floor((gy - 1) / 4) - Math.floor((gy - 1) / 100) + Math.floor((gy - 1) / 400) + j_day_no
    let gy2 = 1, gd2 = 1, gm2 = 1
    let days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    if ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0) days[1] = 29
    let temp = g_day_no
    for (let i = 0; i < 12; i++) {
      if (temp <= days[i]) { gm2 = i + 1; gd2 = temp; break }
      temp -= days[i]
    }
    return new Date(gy, gm2 - 1, gd2)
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
      calculateFinancials(data)
    }
    setFetching(false)
  }

  const calculateFinancials = (data) => {
    if (!data || data.length === 0) {
      setMonthlySummary({ income: 0, expense: 0, saving: 0 })
      setChartData([])
      return
    }

    const dates = data.map(tx => new Date(tx.transaction_date).getTime())
    const latestDate = new Date(Math.max(...dates))
    const latestMonth = latestDate.getMonth()
    const latestYear = latestDate.getFullYear()

    let monthIncome = 0
    let monthExpense = 0
    const totals = {}

    data.forEach(tx => {
      const txDate = new Date(tx.transaction_date)
      if (txDate.getMonth() === latestMonth && txDate.getFullYear() === latestYear) {
        if (tx.type === 'income') {
          monthIncome += Number(tx.amount)
        } else {
          monthExpense += Number(tx.amount)
          totals[tx.category] = (totals[tx.category] || 0) + Number(tx.amount)
        }
      }
    })

    setMonthlySummary({
      income: monthIncome,
      expense: monthExpense,
      saving: monthIncome - monthExpense
    })

    const chartColors = {
      survival: '#ef4444', optional: '#f59e0b', culture: '#3b82f6', extra: '#8b5cf6',
    }
    const dataForChart = [
      { name: 'بقا (ضروری)', key: 'survival', value: totals.survival || 0, color: chartColors.survival },
      { name: 'اختیاری', key: 'optional', value: totals.optional || 0, color: chartColors.optional },
      { name: 'فرهنگ', key: 'culture', value: totals.culture || 0, color: chartColors.culture },
      { name: 'اضافی', key: 'extra', value: totals.extra || 0, color: chartColors.extra },
    ].filter(item => item.value > 0)

    setChartData(dataForChart)
  }

  useEffect(() => {
    const today = new Date()
    setJalaliYear(today.getFullYear() - 621) 
    fetchTransactions()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const gregorianDate = jalaliToGregorian(jalaliYear, jalaliMonth, jalaliDay)
    const year = gregorianDate.getFullYear()
    const month = String(gregorianDate.getMonth() + 1).padStart(2, '0')
    const day = String(gregorianDate.getDate()).padStart(2, '0')
    const dbDate = `${year}-${month}-${day}`

    const transactionData = {
      user_id: session.user.id,
      amount: parseFloat(amount),
      type: type,
      category: type === 'expense' ? category : 'extra',
      description: description,
      transaction_date: dbDate,
    }

    let error;
    if (editingId) {
      // حالت ویرایش
      const { error: updateError } = await supabase
        .from('transactions')
        .update(transactionData)
        .eq('id', editingId)
      error = updateError
    } else {
      // حالت ثبت جدید
      const { error: insertError } = await supabase
        .from('transactions')
        .insert([transactionData])
      error = insertError
    }

    if (error) {
      setMessage('خطا: ' + error.message)
    } else {
      setMessage(editingId ? 'تراکنش ویرایش شد! ✅' : 'تراکنش با موفقیت ثبت شد! ✅')
      setAmount('')
      setDescription('')
      setEditingId(null)
      fetchTransactions()
    }
    setLoading(false)
  }

  // تابع جدید: حذف تراکنش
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

  // تابع جدید: ویرایش تراکنش
  const handleEdit = (tx) => {
    setEditingId(tx.id)
    setAmount(tx.amount)
    setType(tx.type)
    setCategory(tx.category)
    setDescription(tx.description || '')
    
    // تبدیل تاریخ میلادی دیتابیس به شمسی برای فرم
    const d = new Date(tx.transaction_date)
    // یک تبدیل ساده (برای دقت بالا باید از کتابخانه استفاده کرد)
    setJalaliYear(d.getFullYear() - 621)
    setJalaliMonth(d.getMonth() + 1)
    setJalaliDay(d.getDate())
    
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleBackup = () => {
    const dataStr = JSON.stringify(transactions, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `kakeibo-backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const getCategoryName = (cat) => {
    const names = { survival: 'بقا (ضروری)', optional: 'اختیاری', culture: 'فرهنگ', extra: 'اضافی' }
    return names[cat] || cat
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    return new Date(dateString).toLocaleDateString('fa-IR')
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8 bg-white p-4 rounded-xl shadow-sm">
          <h1 className="text-xl font-bold text-gray-800">داشبورد مالی</h1>
          <div className="flex gap-2">
            <button onClick={handleBackup} className="text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 px-4 py-2 rounded-lg transition">دانلود بکاپ</button>
            <button onClick={handleLogout} className="text-sm bg-red-50 text-red-600 hover:bg-red-100 px-4 py-2 rounded-lg transition">خروج</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-2xl shadow-md p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">{editingId ? 'ویرایش تراکنش' : 'ثبت تراکنش جدید'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-2">
                <button type="button" onClick={() => setType('expense')} className={`flex-1 py-2 rounded-lg font-medium transition ${type === 'expense' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>هزینه</button>
                <button type="button" onClick={() => setType('income')} className={`flex-1 py-2 rounded-lg font-medium transition ${type === 'income' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>درآمد</button>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">مبلغ</label>
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required min="0" step="0.01" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="مثلاً 50000" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ</label>
                <div className="flex gap-2">
                  <select value={jalaliDay} onChange={(e) => setJalaliDay(parseInt(e.target.value))} className="flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={jalaliMonth} onChange={(e) => setJalaliMonth(parseInt(e.target.value))} className="flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                  <select value={jalaliYear} onChange={(e) => setJalaliYear(parseInt(e.target.value))} className="flex-1 px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {Array.from({ length: 50 }, (_, i) => 1400 + i).map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              {type === 'expense' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">دسته کاکیبو</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="survival">۱. بقا (ضروریات)</option>
                    <option value="optional">۲. اختیاری (تفریح)</option>
                    <option value="culture">۳. فرهنگ (کتاب و آموزش)</option>
                    <option value="extra">۴. اضافی (پیش‌بینی نشده)</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات (اختیاری)</label>
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="مثلاً خرید نان" />
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50">{loading ? 'در حال ثبت...' : (editingId ? 'ذخیره تغییرات' : 'ثبت تراکنش')}</button>
                {editingId && (
                  <button type="button" onClick={() => { setEditingId(null); setAmount(''); setDescription(''); }} className="px-4 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2.5 rounded-lg transition">لغو</button>
                )}
              </div>
            </form>
            {message && <div className="mt-4 p-3 bg-gray-50 rounded-lg text-center text-sm text-gray-700">{message}</div>}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-md p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4">خلاصه وضعیت این ماه</h2>
              <div className="grid grid-cols-1 gap-3">
                <div className="flex justify-between items-center bg-green-50 p-3 rounded-lg">
                  <span className="text-green-700 font-medium">کل درآمد</span>
                  <span className="text-green-700 font-bold">{monthlySummary.income.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className="flex justify-between items-center bg-red-50 p-3 rounded-lg">
                  <span className="text-red-700 font-medium">کل هزینه</span>
                  <span className="text-red-700 font-bold">{monthlySummary.expense.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className={`flex justify-between items-center p-3 rounded-lg ${monthlySummary.saving >= 0 ? 'bg-blue-50' : 'bg-orange-50'}`}>
                  <span className={`font-medium ${monthlySummary.saving >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>پس‌انداز</span>
                  <span className={`font-bold ${monthlySummary.saving >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>{monthlySummary.saving.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-6 flex flex-col">
              <h2 className="text-lg font-bold text-gray-800 mb-4">گزارش هزینه‌های این ماه</h2>
              {chartData.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-gray-500 text-center">هنوز هزینه‌ای در این ماه ثبت نکرده‌اید.</div>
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
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">تراکنش‌های اخیر</h2>
          {fetching ? (
            <p className="text-center text-gray-500">در حال بارگذاری لیست...</p>
          ) : transactions.length === 0 ? (
            <p className="text-center text-gray-500">هنوز تراکنشی ثبت نکرده‌اید.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {transactions.map((tx) => (
                <li key={tx.id} className="py-3 flex justify-between items-center group">
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">{tx.description || 'بدون توضیحات'}</p>
                    <p className="text-xs text-gray-500 mt-1">{tx.type === 'expense' ? getCategoryName(tx.category) : 'درآمد'} • {formatDate(tx.transaction_date)}</p>
                  </div>
                  
                  {/* دکمه‌های ویرایش و حذف */}
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                    <button onClick={() => handleEdit(tx)} className="text-blue-500 hover:text-blue-700 p-1" title="ویرایش">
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

                  <div dir="ltr" className={`font-bold flex items-center ${tx.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}>
                    {tx.type === 'expense' ? '-' : '+'}{Number(tx.amount).toLocaleString('fa-IR')} تومان
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}