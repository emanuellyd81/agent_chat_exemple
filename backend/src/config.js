import 'dotenv/config';

export function config() {
  const required = ['OPENROUTER_API_KEY', 'OPENROUTER_MODEL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];
  const missing = required.filter(key => !process.env[key]);
  if (missing.length) throw new Error(`Variáveis ausentes: ${missing.join(', ')}`);
  return { port: Number(process.env.PORT || 3000), origin: process.env.APP_ORIGIN || 'http://localhost:3000', openrouterKey: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL, supabaseUrl: process.env.SUPABASE_URL, serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY };
}
