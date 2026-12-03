import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// UWAGA: PODMIEŃ SWOJE KLUCZE
const supabaseUrl = 'https://pfwmurqsnrgbngnjfikk.supabase.co'; 
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmd211cnFzbnJnYm5nbmpmaWtrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5MDgwODUsImV4cCI6MjA3OTQ4NDA4NX0.HqQcV_AK72sFLaHXvqc-IC9zs1BC8N7JjLG0raopoCY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage, 
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});