// DominaEdu — Configuração pública do front-end
// ATENÇÃO: NUNCA coloque GEMINI_API_KEY ou SERVICE_ROLE_KEY aqui!
// A chave do Gemini fica apenas no Supabase (supabase secrets set GEMINI_API_KEY=...).

window.DOMINA_CONFIG = {
  APP_NAME: 'DominaEdu',
  APP_VERSION: '2.1.0',
  // URL do seu projeto Supabase já preenchida:
  SUPABASE_URL: 'https://ktdzlgjpbxupkssaxexc.supabase.co',
  // Cole aqui a sua "anon / publishable key" (Supabase → Project Settings → API):
  SUPABASE_ANON_KEY: 'sb_publishable_oFknO3pNfdnWVD1_XNcFTQ_qdD-7slo',
  get TUTOR_ENDPOINT() {
    return this.SUPABASE_URL ? `${this.SUPABASE_URL.replace(/\/$/, '')}/functions/v1/tutor-gemini` : '';
  },
  DEFAULT_GUARDIAN_PIN: '1234',
  MASTERY_UNLOCK_SCORE: 80
};
