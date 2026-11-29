-- DominaEdu — Seed inicial (Habilidades BNCC + Anexo A CPM-PE 6º Ano + Compêndio do Catecismo)

insert into public.skills (id, grade, subject, track, code, title, summary, unlock_after_skill_id, sort_order) values
  ('mat-4-num', 4, 'Matemática', 'ef_bncc', 'M4.1', 'Sistema de Numeração Decimal até 100.000', 'Ordens, classes, composição, decomposição e valor posicional.', null, 10),
  ('mat-4-op', 4, 'Matemática', 'ef_bncc', 'M4.2', 'As Quatro Operações e Problemas', 'Adição, subtração, multiplicação e divisão com situações-problema.', 'mat-4-num', 20),
  ('mat-4-frac', 4, 'Matemática', 'ef_bncc', 'M4.3', 'Introdução às Frações e Decimais', 'Leitura de frações, fração de quantidade e décimos/centésimos.', 'mat-4-op', 30),
  ('mat-5-mmc', 5, 'Matemática', 'cpm_pe_6', 'CPM-M1', 'Múltiplos, Divisores, Primos, MMC e MDC', 'Critérios de divisibilidade, números primos/compostos e problemas de MMC/MDC.', 'mat-4-frac', 40),
  ('mat-5-frac-op', 5, 'Matemática', 'cpm_pe_6', 'CPM-M2', 'Frações: Equivalência, Simplificação e Operações', 'Número misto, frações próprias/impróprias e operações com frações.', 'mat-5-mmc', 50),
  ('mat-5-porc', 5, 'Matemática', 'cpm_pe_6', 'CPM-M3', 'Porcentagem, Medidas, Geometria e Gráficos', 'Porcentagem em problemas, área, perímetro, prisma, simetria e tabelas.', 'mat-5-frac-op', 60),
  ('pt-4-leitura', 4, 'Português', 'ef_bncc', 'P4.1', 'Leitura: Ideia Principal e Informações Explícitas', 'Localizar informações, tema central e ordem dos fatos no texto.', null, 110),
  ('pt-4-gram', 4, 'Português', 'ef_bncc', 'P4.2', 'Ortografia, Tonicidade e Pontuação', 'Oxítonas, paroxítonas, proparoxítonas, acentuação e sinais de pontuação.', 'pt-4-leitura', 120),
  ('pt-5-cpm-sentido', 5, 'Português', 'cpm_pe_6', 'CPM-P1', 'Relações de Sentido, Implícitos e Intertextualidade', 'Causa e efeito, oposição, ironia, humor, linguagem verbal e não verbal.', 'pt-4-gram', 130),
  ('pt-5-cpm-analise', 5, 'Português', 'cpm_pe_6', 'CPM-P2', 'Classes de Palavras, Verbos, Pronomes e Concordância', 'Tempos verbais (indicativo/subjuntivo/imperativo), pronomes e prefixo/sufixo.', 'pt-5-cpm-sentido', 140),
  ('cie-4-base', 4, 'Ciências', 'ef_bncc', 'C4.1', 'Misturas, Cadeias Alimentares e Microrganismos', 'Transformações reversíveis/irreversíveis e relações nos ecossistemas.', null, 210),
  ('his-4-base', 4, 'História', 'ef_bncc', 'H4.1', 'Migrações, Comércio e Formação do Brasil', 'Deslocamentos humanos, rotas comerciais e patrimônio cultural.', null, 310),
  ('geo-4-base', 4, 'Geografia', 'ef_bncc', 'G4.1', 'Paisagens, Território Brasileiro e Mapas', 'Leitura de mapas, biomas do Brasil e relação campo-cidade.', null, 410),
  ('ing-4-base', 4, 'Inglês', 'ef_bncc', 'I4.1', 'Vocabulário Escolar, Rotina e Cumprimentos', 'Palavras do dia a dia, números, dias da semana e frases curtas.', null, 510)
on conflict (id) do nothing;

insert into public.catechism_lessons (id, part_title, compendium_number, question_title, official_summary, kid_explanation, prayer_tip, quiz_stem, quiz_options, quiz_correct_index, sort_order) values
  (
    'cat-01',
    'Parte I — A Profissão da Fé',
    1,
    'Qual é o desígnio de Deus acerca do homem?',
    'Deus, infinitamente perfeito e bem-aventurado em si mesmo, criou livremente o homem para o tornar participante da sua vida bem-aventurada.',
    'Deus nos criou por amor puro — não porque precisava de algo, mas porque queria compartilhar a alegria e a vida dEle conosco.',
    'Oração rápida: "Senhor, obrigado pela minha vida e pela minha família. Ensina-me a Te amar hoje."',
    'Segundo o Compêndio do Catecismo, por que Deus criou o ser humano?',
    '["Para compartilhar Sua vida e alegria por amor", "Por obrigação de leis da natureza", "Por acaso, sem propósito", "Apenas para trabalhar sem descanso"]'::jsonb,
    0,
    1
  ),
  (
    'cat-02',
    'Parte I — A Profissão da Fé',
    33,
    'O que são os Símbolos da Fé (Credo)?',
    'São fórmulas articuladas, também chamadas profissões de fé ou Credo, mediante as quais a Igreja exprimiu resumidamente as verdades da fé.',
    'O Credo é como um resumo oficial daquilo em que todos os católicos acreditam — rezamos o Credo na Missa para lembrar quem Deus é.',
    'Pratique rezar o início do Credo dos Apóstolos com calma antes de dormir.',
    'Qual é o objetivo do Credo (Símbolo da Fé) na Igreja Católica?',
    '["Substituir toda a Bíblia", "Resumir e professar juntos as principais verdades da fé", "Listar datas históricas de reis", "Ser rezado apenas por padres"]'::jsonb,
    1,
    2
  ),
  (
    'cat-03',
    'Parte II — Os Sete Sacramentos',
    250,
    'Quais são os sete Sacramentos da Igreja?',
    'Batismo, Confirmação (Crisma), Eucaristia, Penitência (Confissão), Unção dos Enfermos, Ordem e Matrimônio.',
    'Os sacramentos são sinais visíveis deixados por Jesus que nos dão a graça de Deus em cada fase importante da vida.',
    'Agradeça a Deus pelo dia do seu Batismo e peça força para viver o bem.',
    'Quantos são os Sacramentos instituídos por Cristo e celebrados pela Igreja Católica?',
    '["Três", "Cinco", "Sete", "Dez"]'::jsonb,
    2,
    3
  )
on conflict (id) do nothing;
