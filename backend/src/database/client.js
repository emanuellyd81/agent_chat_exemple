import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';

export const db = createClient(config().supabaseUrl, config().serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
export function unwrap(result) { if (result.error) throw result.error; return result.data; }
