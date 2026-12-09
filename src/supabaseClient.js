import { createClient } from '@supabase/supabase-js'

// ⚠️ این دو مقدار را باید از داشبورد Supabase خودت کپی کنی
const supabaseUrl = 'https://bsadyvetpcrnevspvojm.supabase.co'
const supabaseAnonKey = 'sb_publishable_cuzN0stcX72L5jU_ls_KKQ_gzY0u-Fx'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)