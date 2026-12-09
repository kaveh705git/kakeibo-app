import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { DayPicker } from 'react-day-picker/persian'
import 'react-day-picker/dist/style.css'
import CustomCaption from './CustomCaption'

export default function Dashboard({ session }) {
  const [amount, setAmount] = useState('')
  const [type, setType] = useState('expense')
  const [category, setCategory] = useState('survival')
  const [description, setDescription] = useState('')
  const [transactionDate, setTransactionDate] = useState(new Date())
  const [showCalendar, setShowCalendar] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const [transactions, setTransactions] = useState([])
  const [fetching, setFetching] = useState(true)
  const [chartData, setChartData] = useState([])

  // وضعیت ماه و سال برای هدر تقویم
  const [calendarMonth, setCalendarMonth] = useState(new Date())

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
      calculateChartData(data)
    }
    setFetching(false)
  }

  const calculateChartData = (data) => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    const currentMonthExpenses = data.filter(tx => {
      const txDate = new Date(tx.transaction_date)
      return tx.type === 'expense' && 
             txDate.getMonth() === currentMonth && 
             txDate.getFullYear() === currentYear
    })

    const totals = currentMonthExpenses.reduce((acc, tx) => {
      acc[tx.category] = (acc[tx.category] || 0) + Number(tx.amount)
      return acc
    }, {})

    const chartColors = {
      survival: '#ef4444',
      optional: '#f59e0b',
      culture: '#3b82f6',
      extra: '#8b5cf6',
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
    fetchTransactions()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const year = transactionDate.getFullYear()
    const month = String(transactionDate.getMonth() + 1).padStart(2, '0')
    const day = String(transactionDate.getDate()).padStart(2, '0')
    const dbDate = `${year}-${month}-${day}`

    const { error } = await supabase.from('transactions').insert([
      {
        user_id: session.user.id,
        amount: parseFloat(amount),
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
      setTransactionDate(new Date())
      fetchTransactions()
    }
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const getCategoryName = (cat) => {
    const names = {
      survival: 'بقا (ضروری)',
      optional: 'اختیاری',
      culture: 'فرهنگ',
      extra: 'اضافی',
    }
    return names[cat] || cat
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    return new Date(dateString).toLocaleDateString('fa-IR')
  }

  const formatDisplayDate = (date) => {
    if (!date) return ''
    return date.toLocaleDateString('fa-IR')
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8 bg-white p-4 rounded-xl shadow-sm">
          <h1 className="text-xl font-bold text-gray-800">داشبورد مالی</h1>
          <button
            onClick={handleLogout}
            className="text-sm bg-red-50 text-red-600 hover:bg-red-100 px-4 py-2 rounded-lg transition"
          >
            خروج
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-2xl shadow-md p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">ثبت تراکنش جدید</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={`flex-1 py-2 rounded-lg font-medium transition ${
                    type === 'expense' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  هزینه
                </button>
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={`flex-1 py-2 rounded-lg font-medium transition ${
                    type === 'income' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  درآمد
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">مبلغ</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="مثلاً 50000"
                />
              </div>

              {/* فیلد تاریخ با تقویم شمسی و هدر سفارشی */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ</label>
                <button
                  type="button"
                  onClick={() => setShowCalendar(!showCalendar)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-right bg-white"
                >
                  {formatDisplayDate(transactionDate)}
                </button>
                {showCalendar && (
                  <div className="absolute z-10 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2">
                    <DayPicker
                      mode="single"
                      selected={transactionDate}
                      month={calendarMonth}
                      onMonthChange={setCalendarMonth}
                      onSelect={(date) => {
                        if (date) {
                          setTransactionDate(date)
                          setShowCalendar(false)
                        }
                      }}
                      dir="rtl"
                      components={{
                        Caption: (props) => (
                          <CustomCaption
                            displayMonth={props.displayMonth}
                            onMonthChange={setCalendarMonth}
                            onYearChange={setCalendarMonth}
                          />
                        ),
                      }}
                    />
                  </div>
                )}
              </div>

              {type === 'expense' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">دسته کاکیبو</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="survival">۱. بقا (ضروریات)</option>
                    <option value="optional">۲. اختیاری (تفریح)</option>
                    <option value="culture">۳. فرهنگ (کتاب و آموزش)</option>
                    <option value="extra">۴. اضافی (پیش‌بینی نشده)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات (اختیاری)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="مثلاً خرید نان"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50"
              >
                {loading ? 'در حال ثبت...' : 'ثبت تراکنش'}
              </button>
            </form>

            {message && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg text-center text-sm text-gray-700">
                {message}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-md p-6 flex flex-col">
            <h2 className="text-lg font-bold text-gray-800 mb-4">گزارش هزینه‌های این ماه (کاکیبو)</h2>
            {chartData.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-gray-500 text-center">
                هنوز هزینه‌ای در این ماه ثبت نکرده‌اید.
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center" style={{ direction: 'ltr' }}>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => Number(value).toLocaleString('fa-IR') + ' تومان'} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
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
                <li key={tx.id} className="py-3 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-800">
                      {tx.description || 'بدون توضیحات'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {tx.type === 'expense' ? getCategoryName(tx.category) : 'درآمد'} • {formatDate(tx.transaction_date)}
                    </p>
                  </div>
                  <div className={`font-bold ${tx.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}>
                    {tx.type === 'expense' ? '-' : '+'}
                    {Number(tx.amount).toLocaleString('fa-IR')} تومان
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