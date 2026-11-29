# DominaEdu — Guia para Revisões Pontuais (Claude / Codex / Gemini)

Este arquivo serve como contexto curto para qualquer IA que abrir o repositório.

## Objetivo do Projeto
Plataforma PWA de reforço escolar do **1º ao 9º ano do Ensino Fundamental** (com liberação progressiva por nível), rotina com horário por disciplina, **Arena da Tabuada (estilo Kumon)**, **Modo Foco Colégio Militar (CPM-PE — 6º ano / banca IAUPE)**, **Ensino Religioso (Compêndio do Catecismo da Igreja Católica)**, **Biblioteca interna (Livros/HQs)**, **Player YouTube curado** e **Tutor IA via Gemini**.

## Regras de Ouro
1. **Segurança:** NUNCA colocar `GEMINI_API_KEY` ou `SERVICE_ROLE_KEY` em `dist/`. Toda chamada ao Gemini passa por `supabase/functions/tutor-gemini/index.ts`.
2. **Responsividade:** Tema escolar claro, legível para crianças de 10 anos, funcionando bem em celular (navegação inferior) e notebook (barra lateral).
3. **Sem dependências pesadas:** `dist/` deve continuar rodando diretamente como PWA estático publicado na Cloudflare Workers Assets (`wrangler.jsonc`).
4. **Progresso offline-first:** Salvar estado local em `localStorage` com sincronização opcional para o Supabase quando configurado em `dist/js/config.js`.
5. **Economia de escopo:** Ao pedir ajuda ao Claude (Free), enviar apenas 1 arquivo por vez + o trecho relevante de `ARCHITECTURE.md`.
