# DominaEdu

Plataforma PWA de reforço escolar do **1º ao 9º ano do Ensino Fundamental** com rotina por disciplina, **Arena da Tabuada (estilo Kumon)**, **Modo Foco Colégio Militar (CPM-PE — 6º ano)**, **Ensino Religioso (Catecismo Católico)**, **Espaço de Leitura (Livros e HQs)**, **Player de Vídeos do YouTube curado** e **Tutor IA com Gemini**.

## Como testar agora no seu computador
1. Extraia o ZIP do projeto em uma pasta (ex.: `C:\Users\Walyson Caio\Documents\domina-edu`).
2. Abra o arquivo `dist/index.html` no navegador (ou rode `npx serve dist` / `python -m http.server 8080 -d dist`).
3. O app já funciona imediatamente em modo local (com salvamento automático no navegador). O PIN padrão do **Modo Responsável** é **`1234`**.

## Passo 1 — Subir no GitHub (repositório novo)
1. Crie um repositório vazio no GitHub chamado `domina-edu`.
2. No terminal dentro da pasta `domina-edu`, execute:
```bash
git init
git branch -M main
git remote add origin https://github.com/WalysonCaio/domina-edu.git
git remote -v
git add .
git commit -m "feat: estrutura inicial do DominaEdu"
git push -u origin main
```

## Passo 2 — Configurar a nova conta do Supabase
1. Crie um novo projeto no [Supabase](https://supabase.com/).
2. No **SQL Editor**, execute `supabase/migrations/001_domina_edu_init.sql` e depois `supabase/seed/001_seed_inicial.sql`.
3. Em **Storage**, crie o bucket `library-files` (para guardar PDFs e HQs do acervo).
4. Em **Settings → API**, copie a `Project URL` e a `anon public key` e cole em `dist/js/config.js`.
5. Para ativar o **Tutor IA (Gemini)** com segurança (sem expor sua chave no navegador):
```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase secrets set GEMINI_API_KEY="SUA_CHAVE_DO_GEMINI_AQUI"
supabase functions deploy tutor-gemini
```

## Passo 3 — Publicar na nova conta da Cloudflare
1. Instale/autentique o Wrangler na sua nova conta Cloudflare:
```bash
npx wrangler login
npx wrangler deploy
```
2. Sempre que atualizar o site, faça `git push` e rode `npx wrangler deploy` (ou conecte o repositório `domina-edu` direto no painel da Cloudflare para deploy automático a cada push).

## Fontes de conteúdo aberto referenciadas
- **Edital CPM-PE (Anexo A — 6º ano EF e 1º ano EM):** Portarias PMPE 2025/2026 (banca IAUPE / UPENET).
- **Ensino Religioso:** [Compêndio do Catecismo da Igreja Católica — Vatican.va](https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_po.html).
- **Acervo gratuito de leitura:** [MEC Livros / Domínio Público](https://www.gov.br/mec/pt-br/mec-livros) e [StoryWeaver](https://storyweaver.org.in/).
