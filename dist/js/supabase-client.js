// DominaEdu — Cliente leve Supabase (Auth do Responsável + Sync de Perfis de Alunos + JWT Tutor IA)
// Zero dependências externas: usa apenas fetch nativo contra a API oficial do Supabase.
(function (root) {
  'use strict';

  const SESSION_KEY = 'domina_edu_auth_session_v1';

  function cfg() {
    return root.DOMINA_CONFIG || {};
  }

  function isConfigured() {
    const c = cfg();
    return Boolean(c.SUPABASE_URL && c.SUPABASE_ANON_KEY);
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveSession(session) {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function authHeaders(extra = {}) {
    const c = cfg();
    const s = getSession();
    const h = {
      apikey: c.SUPABASE_ANON_KEY || '',
      'Content-Type': 'application/json',
      ...extra
    };
    if (s && s.access_token) h.Authorization = `Bearer ${s.access_token}`;
    return h;
  }

  async function signUp(email, password, guardianName) {
    if (!isConfigured()) return { error: 'Cole sua SUPABASE_ANON_KEY em dist/js/config.js para ativar a nuvem.' };
    const res = await fetch(`${cfg().SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        email,
        password,
        data: { guardian_name: guardianName || 'Responsável' }
      })
    });
    const data = await res.json();
    if (!res.ok) return { error: data.msg || data.error_description || data.error || 'Erro ao criar conta.' };
    if (data.access_token && data.user) {
      saveSession({ access_token: data.access_token, refresh_token: data.refresh_token, user: data.user });
      return { session: getSession(), needsEmailConfirm: false };
    }
    return { session: null, needsEmailConfirm: true };
  }

  async function signIn(email, password) {
    if (!isConfigured()) return { error: 'Cole sua SUPABASE_ANON_KEY em dist/js/config.js para ativar a nuvem.' };
    const res = await fetch(`${cfg().SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error_description || data.msg || 'E-mail ou senha inválidos.' };
    saveSession({ access_token: data.access_token, refresh_token: data.refresh_token, user: data.user });
    return { session: getSession() };
  }

  function signOut() {
    saveSession(null);
  }

  async function fetchStudents() {
    const s = getSession();
    if (!isConfigured() || !s || !s.access_token) return { data: null };
    const res = await fetch(`${cfg().SUPABASE_URL}/rest/v1/student_profiles?select=*&order=created_at.asc`, {
      headers: authHeaders()
    });
    if (!res.ok) return { error: `Falha ao carregar perfis (${res.status}). Rode a migration 002 no Supabase.` };
    return { data: await res.json() };
  }

  async function upsertStudent(student) {
    const s = getSession();
    if (!isConfigured() || !s || !s.access_token || !s.user) return { skipped: true };
    const payload = {
      id: student.cloudId || undefined,
      guardian_id: s.user.id,
      student_name: student.studentName,
      avatar: student.avatar || '🎒',
      current_grade: student.currentGrade,
      unlocked_max_grade: student.unlockedMaxGrade,
      target_track: student.targetTrack || 'cpm_pe_6',
      xp: student.xp || 0,
      streak_days: student.streakDays || 1,
      study_seconds_today: student.studySecondsToday || 0,
      state_snapshot: student
    };
    const isUpdate = Boolean(student.cloudId);
    const url = isUpdate
      ? `${cfg().SUPABASE_URL}/rest/v1/student_profiles?id=eq.${encodeURIComponent(student.cloudId)}`
      : `${cfg().SUPABASE_URL}/rest/v1/student_profiles`;
    const res = await fetch(url, {
      method: isUpdate ? 'PATCH' : 'POST',
      headers: authHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify(payload)
    });
    if (!res.ok) return { error: `Erro ao sincronizar perfil (${res.status}).` };
    const rows = await res.json();
    return { data: Array.isArray(rows) ? rows[0] : rows };
  }

  async function deleteStudent(cloudId) {
    const s = getSession();
    if (!isConfigured() || !s || !s.access_token || !cloudId) return { skipped: true };
    const res = await fetch(`${cfg().SUPABASE_URL}/rest/v1/student_profiles?id=eq.${encodeURIComponent(cloudId)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return { ok: res.ok };
  }

  async function askTutor(message, grade, subject) {
    const s = getSession();
    if (!isConfigured()) return { offline: true };
    if (!s || !s.access_token) {
      return { error: 'Faça login na Conta do Responsável (aba Conta / Nuvem) para conversar com o Tutor Gemini.' };
    }
    const res = await fetch(cfg().TUTOR_ENDPOINT, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ message, grade, subject })
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error || `Erro no Tutor IA (${res.status}).` };
    return { reply: data.reply };
  }

  root.DominaCloud = {
    isConfigured,
    getSession,
    signUp,
    signIn,
    signOut,
    fetchStudents,
    upsertStudent,
    deleteStudent,
    askTutor
  };
})(window);
