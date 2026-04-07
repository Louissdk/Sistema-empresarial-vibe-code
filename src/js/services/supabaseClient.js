// supabaseClient.js (services)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = 'https://seuxnezrtmvjyofjbcga.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_K2Grk1ukw8E-yQt3IlszSQ_Cvlq537L'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
window.supabase = supabase
console.log('✅ Supabase carregado (services)')

export { supabase }
