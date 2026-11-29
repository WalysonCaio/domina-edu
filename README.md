# DominaEdu

Plataforma PWA de reforço escolar do **1º ao 9º ano do Ensino Fundamental** com perfis de **Responsável e Aluno**, rotina com horário por disciplina, **Arena da Tabuada (Cálculo Rápido)**, **Modo Foco Colégio Militar (CPM-PE — 6º ano)**, **Ensino Religioso (Catecismo Católico)**, **Biblioteca interna (Livros e HQs)**, **Sala de Vídeo do YouTube curada** e **Tutor IA com Gemini**.

## Atualização — Etapa 2.1 (Perfis Responsável + Aluno + Nuvem)
1. **No Supabase (SQL Editor):** rode a nova migration **`supabase/migrations/002_family_profiles_and_sync.sql`**.
2. **Em `dist/js/config.js`:** confira que `SUPABASE_URL` está preenchido e cole sua **`SUPABASE_ANON_KEY`** (em Project Settings → API).
3. **Subir no GitHub e publicar na Cloudflare:**
```bash
git remote -v
git add .
git commit -m "feat: etapa 2.1 perfis responsavel-aluno, sync supabase e responsividade"
git push origin main
npx wrangler deploy
```
4. **No aplicativo publicado (`https://domina-edu.wcaio-edu.workers.dev`):**
   - Clique em **Conta / Nuvem** para criar a conta do **Responsável** (e-mail e senha).
   - Entre no **Modo Responsável** (PIN padrão `1234`) para criar o **Perfil do Aluno**, montar os horários da rotina, cadastrar vídeos e acompanhar o boletim.
   - O aluno acessa o próprio perfil com 1 toque e pode revisar livremente todos os anos anteriores até o ano atual.
