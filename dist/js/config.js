// DominaEdu — Configuração pública do front-end
// ATENÇÃO: NUNCA coloque GEMINI_API_KEY ou SERVICE_ROLE_KEY aqui!
// A chave do Gemini fica apenas no Supabase (supabase secrets set GEMINI_API_KEY=...).

window.DOMINA_CONFIG = {
  APP_NAME: 'DominaEdu',
  APP_VERSION: '1.0.0',
  // Preencha com os dados da sua nova conta Supabase quando ativar a nuvem:
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  // Endpoint da Edge Function (preenchido automaticamente quando SUPABASE_URL existir):
  get TUTOR_ENDPOINT() {
    return this.SUPABASE_URL ? `${this.SUPABASE_URL.replace(/\/$/, '')}/functions/v1/tutor-gemini` : '';
  },
  DEFAULT_GUARDIAN_PIN: '1234',
  MASTERY_UNLOCK_SCORE: 80
};
