# DominaEdu — Guia para Revisões Pontuais (Claude / Codex / Gemini)

Este arquivo serve como contexto curto para qualquer IA que abrir o repositório.

## Objetivo do Projeto
Plataforma PWA de reforço escolar do **1º ao 9º ano do Ensino Fundamental** (anos anteriores 100% liberados para revisão; anos seguintes desbloqueados progressivamente), rotina com horário por disciplina, **Arena da Tabuada (Cálculo Rápido)**, **Modo Foco Colégio Militar (CPM-PE — 6º ano / banca IAUPE)**, **Ensino Religioso (Compêndio do Catecismo da Igreja Católica)**, **Biblioteca interna (Livros/HQs)**, **Player YouTube curado** e **Tutor IA via Gemini**.

## Regras de Ouro
1. **Marca limpa:** NUNCA usar nomes de terceiros em telas, códigos ou textos — usar **Arena da Tabuada / Cálculo Rápido**.
2. **Perfis Familiares:** O Responsável faz login (Supabase Auth) e cria/gerencia um ou mais perfis de Alunos (`student_profiles`). O aluno entra com 1 toque; o Painel do Responsável é protegido por PIN.
3. **Segurança:** NUNCA colocar `GEMINI_API_KEY` ou `SERVICE_ROLE_KEY` em `dist/`. Toda chamada ao Gemini passa por `supabase/functions/tutor-gemini/index.ts` com Bearer JWT do usuário logado.
4. **Responsividade:** Tema escolar claro, legível para crianças de 10 anos, funcionando bem em celular (barra inferior + drawer lateral) e notebook (sidebar fixa).
5. **Sem dependências pesadas:** `dist/` roda diretamente como PWA estático publicado na Cloudflare Workers Assets (`wrangler.jsonc`).
