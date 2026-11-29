// DominaEdu — Base curricular embarcada (Temática Academia Jedi / Padawan + 1º ao 9º + CPM-PE + Catecismo + Biblioteca)
(function (root) {
  'use strict';

  const AVATARS = ['⚔️', '🌟', '🦉', '🚀', '🛡️', '📘', '🎓', '🌌'];

  const RANKS = [
    { name: 'Iniciado Jedi', minXp: 0, badge: '✨', saber: '#38bdf8' },
    { name: 'Aprendiz Padawan', minXp: 250, badge: '⚔️', saber: '#22c55e' },
    { name: 'Padawan Guardião', minXp: 700, badge: '🛡️', saber: '#3b82f6' },
    { name: 'Cavaleiro Jedi', minXp: 1500, badge: '🌟', saber: '#a855f7' },
    { name: 'Mestre Jedi CPM', minXp: 3000, badge: '🏅', saber: '#facc15' }
  ];

  const DEFAULT_ROUTINE = [
    { id: 'r1', time: '14:00', duration: 15, subject: 'Arena da Tabuada', focus: '1 folha de cálculo rápido + revisão dos erros', done: false },
    { id: 'r2', time: '14:20', duration: 25, subject: 'Matemática', focus: 'Micro-habilidade do nível atual (meta 80+)', done: false },
    { id: 'r3', time: '14:50', duration: 25, subject: 'Português', focus: 'Leitura, gramática e interpretação padrão CPM-PE', done: false },
    { id: 'r4', time: '15:20', duration: 15, subject: 'Ensino Religioso', focus: '1 lição do Compêndio do Catecismo + oração', done: false },
    { id: 'r5', time: '15:40', duration: 20, subject: 'Leitura / Ciências & Humanas', focus: '1 capítulo dos Arquivos de Leitura ou trilha do dia', done: false }
  ];

  const GRADES_CATALOG = [
    { grade: 1, stage: 'Fundamental I', label: '1º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Ensino Religioso'] },
    { grade: 2, stage: 'Fundamental I', label: '2º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Ensino Religioso'] },
    { grade: 3, stage: 'Fundamental I', label: '3º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Ensino Religioso'] },
    { grade: 4, stage: 'Fundamental I', label: '4º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês', 'Ensino Religioso'] },
    { grade: 5, stage: 'Fundamental I', label: '5º Ano (Base CPM)', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês', 'Ensino Religioso'] },
    { grade: 6, stage: 'Fundamental II', label: '6º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês', 'Ensino Religioso'] },
    { grade: 7, stage: 'Fundamental II', label: '7º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês', 'Ensino Religioso'] },
    { grade: 8, stage: 'Fundamental II', label: '8º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês', 'Ensino Religioso'] },
    { grade: 9, stage: 'Fundamental II', label: '9º Ano', subjects: ['Português', 'Matemática', 'Ciências', 'História', 'Geografia', 'Inglês', 'Ensino Religioso'] }
  ];

  const SKILLS = [
    { id: 'mat-1-soma', grade: 1, subject: 'Matemática', track: 'ef_bncc', code: 'M1.1', title: 'Contagem e Adição Simples', summary: 'Somar quantidades pequenas e resolver probleminhas do dia a dia.', example: 'Se você tem 7 lápis e ganha 5, conte adiante: 8, 9, 10, 11, 12. Logo, 7 + 5 = 12.', unlockAfter: null, parametric: true },
    { id: 'pt-1-silabas', grade: 1, subject: 'Português', track: 'ef_bncc', code: 'P1.1', title: 'Sílabas, Vogais e Leitura de Palavras', summary: 'Separar sílabas e reconhecer sons das letras na formação de palavras.', example: 'A palavra ES-CO-LA tem 3 sílabas e começa com a vogal E.', unlockAfter: null, parametric: false },
    { id: 'mat-2-sub', grade: 2, subject: 'Matemática', track: 'ef_bncc', code: 'M2.1', title: 'Subtração e Dezenas', summary: 'Tirar quantidades, completar dezenas e conferir o resultado.', example: 'Para calcular 42 − 15, faça 42 − 10 = 32 e depois 32 − 5 = 27.', unlockAfter: null, parametric: true },
    { id: 'pt-2-frases', grade: 2, subject: 'Português', track: 'ef_bncc', code: 'P2.1', title: 'Frases, Pontuação Básica e Sinônimos', summary: 'Ponto final, interrogação, exclamação e palavras com sentido parecido.', example: '"Alegre" e "feliz" são sinônimos porque têm sentido parecido.', unlockAfter: null, parametric: false },
    { id: 'mat-3-mult', grade: 3, subject: 'Matemática', track: 'ef_bncc', code: 'M3.1', title: 'Multiplicação e Organização Retangular', summary: 'Ideia de parcelas iguais, dobro, triplo e base da tabuada.', example: '4 fileiras com 6 cadeiras cada correspondem a 4 × 6 = 24 cadeiras.', unlockAfter: null, parametric: true },
    { id: 'pt-3-ortog', grade: 3, subject: 'Português', track: 'ef_bncc', code: 'P3.1', title: 'Ortografia (M antes de P e B, R/RR, S/SS)', summary: 'Regras práticas para escrever corretamente sem errar na redação.', example: 'Antes de P e B usamos sempre M: caMpo, boMba, teMpo.', unlockAfter: null, parametric: false },
    { id: 'mat-4-num', grade: 4, subject: 'Matemática', track: 'ef_bncc', code: 'M4.1', title: 'Sistema de Numeração Decimal', summary: 'Ordens, classes, composição, decomposição e valor posicional.', example: 'No número 4.725, o algarismo 7 ocupa a casa das centenas, então seu valor posicional é 700.', unlockAfter: null, parametric: true },
    { id: 'mat-4-op', grade: 4, subject: 'Matemática', track: 'ef_bncc', code: 'M4.2', title: 'As Quatro Operações e Problemas', summary: 'Adição, subtração, multiplicação e divisão em situações-problema.', example: 'Se 5 caixas têm 12 lápis cada, fazemos 5 × 12 = 60 lápis no total.', unlockAfter: 'mat-4-num', parametric: true },
    { id: 'mat-4-frac', grade: 4, subject: 'Matemática', track: 'ef_bncc', code: 'M4.3', title: 'Frações e Números Decimais', summary: 'Fração de quantidade, décimos, centésimos e comparação.', example: 'Para achar 3/4 de 20, divida 20 por 4 (= 5) e multiplique por 3 (= 15).', unlockAfter: 'mat-4-op', parametric: true },
    { id: 'pt-4-leitura', grade: 4, subject: 'Português', track: 'ef_bncc', code: 'P4.1', title: 'Leitura: Tema, Ideia Principal e Implícitos', summary: 'Compreensão de textos, gêneros e informações explícitas e implícitas.', example: 'Leia primeiro o título e pergunte: "Sobre o que este texto fala do começo ao fim?" — isso revela o tema.', unlockAfter: null, parametric: false },
    { id: 'pt-4-gram', grade: 4, subject: 'Português', track: 'ef_bncc', code: 'P4.2', title: 'Tonicidade, Ortografia e Pontuação', summary: 'Oxítonas, paroxítonas, proparoxítonas e efeitos de sentido da pontuação.', example: 'Toda palavra proparoxítona (sílaba tônica na antepenúltima) é acentuada: má-gi-co, ár-vo-re, lâmpada.', unlockAfter: 'pt-4-leitura', parametric: false },
    { id: 'cie-4-base', grade: 4, subject: 'Ciências', track: 'ef_bncc', code: 'C4.1', title: 'Misturas e Cadeias Alimentares', summary: 'Produtores, consumidores, decompositores e misturas do cotidiano.', example: 'As plantas são produtoras porque fabricam o próprio alimento usando luz solar (fotossíntese).', unlockAfter: null, parametric: false },
    { id: 'his-4-base', grade: 4, subject: 'História', track: 'ef_bncc', code: 'H4.1', title: 'Migrações e Formação do Brasil', summary: 'Deslocamentos humanos, povos originários e cultura brasileira.', example: 'A cultura do Brasil nasceu do encontro entre povos indígenas, africanos e europeus.', unlockAfter: null, parametric: false },
    { id: 'geo-4-base', grade: 4, subject: 'Geografia', track: 'ef_bncc', code: 'G4.1', title: 'Regiões, Biomas e Leitura de Mapas', summary: 'Região Nordeste, Caatinga, legenda e orientação nos mapas.', example: 'Petrolina fica no Sertão de Pernambuco, no bioma da Caatinga, banhada pelo Rio São Francisco.', unlockAfter: null, parametric: false },
    { id: 'mat-5-mmc', grade: 5, subject: 'Matemática', track: 'cpm_pe_6', code: 'CPM-M1', title: 'Múltiplos, Divisores, Primos, MMC e MDC', summary: 'Tópico clássico do Anexo A do CPM-PE (6º ano).', example: 'O MMC(4, 6) é o menor múltiplo comum diferente de zero: múltiplos de 4 (4,8,12...) e de 6 (6,12...) → 12.', unlockAfter: 'mat-4-frac', parametric: true },
    { id: 'mat-5-porc', grade: 5, subject: 'Matemática', track: 'cpm_pe_6', code: 'CPM-M2', title: 'Porcentagem, Medidas e Geometria', summary: 'Situações-problema de porcentagem, área, perímetro e simetria.', example: '25% de 80 é igual a um quarto de 80: 80 ÷ 4 = 20.', unlockAfter: 'mat-5-mmc', parametric: true },
    { id: 'pt-5-cpm-sentido', grade: 5, subject: 'Português', track: 'cpm_pe_6', code: 'CPM-P1', title: 'Relações de Sentido, Humor e Conectivos', summary: 'Causa e efeito, oposição, finalidade, ironia e linguagem figurada (Anexo A).', example: 'Palavras como "mas", "porém" e "contudo" indicam ideia de oposição entre frases.', unlockAfter: 'pt-4-gram', parametric: false }
  ];

  const STATIC_QUESTIONS = {
    'pt-1-silabas': [{ stem: 'Quantas sílabas tem a palavra CA-DER-NO?', options: ['2 sílabas', '3 sílabas', '4 sílabas', '5 sílabas'], correctIndex: 1, explanation: 'CA-DER-NO se divide em 3 sílabas.' }],
    'pt-2-frases': [{ stem: 'Qual sinal usamos no final de uma pergunta como "Você já estudou hoje__"?', options: ['Ponto final (.)', 'Ponto de interrogação (?)', 'Vírgula (,)', 'Dois pontos (:)'], correctIndex: 1, explanation: 'Frases interrogativas (perguntas) terminam com ponto de interrogação (?).' }],
    'pt-3-ortog': [{ stem: 'Qual palavra está escrita CORRETAMENTE segundo a regra do M antes de P e B?', options: ['canpo', 'bonba', 'também', 'tenpo'], correctIndex: 2, explanation: 'Antes de P e B usamos sempre a letra M: taMbém, caMpo, boMba, teMpo.' }],
    'pt-4-leitura': [
      { stem: 'Leia: "Apesar da chuva forte naquela manhã, Clara vestiu sua capa amarela e chegou pontualmente à escola para a feira de ciências." Qual informação está EXPLÍCITA na frase?', options: ['Clara não gostava de feiras de ciências.', 'Clara chegou no horário combinado à escola.', 'A chuva cancelou a feira de ciências.', 'Clara esqueceu sua capa em casa.'], correctIndex: 1, explanation: 'A frase diz diretamente que Clara "chegou pontualmente à escola", ou seja, no horário.' },
      { stem: 'Em uma fábula, o texto costuma terminar com uma frase curta que resume um ensinamento de vida. Como se chama essa parte?', options: ['Índice', 'Moral da história', 'Manchete', 'Legenda'], correctIndex: 1, explanation: 'As fábulas apresentam uma "moral da história" para transmitir um ensinamento.' }
    ],
    'pt-4-gram': [
      { stem: 'Qual das alternativas apresenta APENAS palavras proparoxítonas?', options: ['café, cipó, sofá', 'árvore, lâmpada, música', 'caderno, lápis, escola', 'saúde, baú, país'], correctIndex: 1, explanation: 'Em ár-vo-re, lâm-pa-da e mú-si-ca a sílaba tônica é sempre a antepenúltima — todas proparoxítonas.' },
      { stem: 'Na frase "Que alegria ver você aqui!", o ponto de exclamação indica:', options: ['Uma dúvida', 'Uma emoção/entusiasmo', 'Uma enumeração de itens', 'Uma pausa para explicação'], correctIndex: 1, explanation: 'O ponto de exclamação expressa emoções como alegria, surpresa ou admiração.' }
    ],
    'pt-5-cpm-sentido': [
      { stem: 'Na frase "Estudou todos os dias com calma, portanto conseguiu uma excelente nota no simulado", a palavra "portanto" indica ideia de:', options: ['Oposição', 'Conclusão', 'Tempo', 'Alternância'], correctIndex: 1, explanation: '"Portanto" é um conectivo de conclusão.' },
      { stem: 'Em "O computador dormiu no meio da tarefa", há um exemplo de linguagem figurada porque:', options: ['O computador realmente precisa de cama.', 'Foi atribuída uma ação humana (dormir) a um objeto.', 'A frase está no modo imperativo.', 'Existe um erro de concordância verbal.'], correctIndex: 1, explanation: 'Dar características humanas a seres inanimados é personificação.' }
    ],
    'cie-4-base': [{ stem: 'Em uma cadeia alimentar formada por Capim → Gafanhoto → Sapo → Cobra, qual ser vivo é o PRODUTOR?', options: ['Capim', 'Gafanhoto', 'Sapo', 'Cobra'], correctIndex: 0, explanation: 'O capim produz seu próprio alimento pela fotossíntese.' }],
    'his-4-base': [{ stem: 'Por que muitas cidades brasileiras surgiram próximas a grandes rios, como o Rio São Francisco?', options: ['Apenas para tirar fotos bonitas.', 'Porque os rios fornecem água, pesca, transporte e terras férteis.', 'Porque não existiam estradas em nenhum lugar do mundo.', 'Por determinação de leis recentes.'], correctIndex: 1, explanation: 'Rios garantiam água potável, alimento, irrigação e transporte.' }],
    'geo-4-base': [{ stem: 'Qual é o principal bioma predominante no Sertão de Pernambuco (região de Petrolina)?', options: ['Amazônia', 'Pantanal', 'Caatinga', 'Pampa'], correctIndex: 2, explanation: 'A Caatinga é o bioma predominante no semiárido nordestino, incluindo Petrolina.' }]
  };

  const CPM_ANEXO_A_6ANO = {
    portugues: [
      'Finalidade e gêneros textuais em múltiplos suportes e material gráfico',
      'Relações entre textos (intertextualidade) e vocabulário pelo contexto',
      'Tema, ideia principal, ideias secundárias e ordenação de fatos',
      'Informações explícitas e implícitas; linguagem verbal e não verbal',
      'Variedades linguísticas (oralidade e escrita)',
      'Relações de sentido: causa/efeito, finalidade, conclusão, oposição, analogia, ordem, alternância, tempo',
      'Elementos da narrativa (narrador, foco narrativo, personagens, enredo, tempo, espaço)',
      'Classes de palavras, concordância verbal/nominal e pontuação',
      'Ortografia (Acordo Ortográfico), tonicidade e acentuação',
      'Prefixação/sufixação, sinonímia/antonímia, ironia, humor e linguagem figurada',
      'Verbos (indicativo, subjuntivo e imperativo) e pronomes (pessoais, demonstrativos, tratamento, possessivos)'
    ],
    matematica: [
      'I. Sistema de Numeração Decimal (ordens, classes, valor posicional, pares/ímpares)',
      'II. Números Decimais (inteiros, décimos, centésimos, milésimos e problemas)',
      'III. Frações e Números Racionais (fração de quantidade, misto, equivalência, simplificação e operações)',
      'IV. Operações com Naturais (4 operações, cálculo mental, MMC, MDC, primos, expressões e combinatória)',
      'V. Medidas (comprimento, área, massa, capacidade, tempo e volume do prisma)',
      'VI. Simetria (figuras simétricas e eixo de simetria)',
      'VIII. Geometria (reta, semirreta, paralelas/perpendiculares, ângulos, polígonos, triângulos, quadriláteros, circunferência)',
      'IX. Porcentagem (situações-problema)',
      'X. Estatística (interpretação e construção de tabelas e gráficos)'
    ]
  };

  const CPM_SIMULADO_PT = [
    { stem: 'Leia o trecho: "Mesmo cansado após o treino, Lucas revisou a tabuada antes de dormir porque sonhava em vestir a farda do Colégio Militar." A palavra "porque" estabelece relação de:', options: ['Oposição', 'Causa / explicação', 'Alternância', 'Comparação', 'Finalidade'], correctIndex: 1, explanation: '"Porque" introduz o motivo (causa).' },
    { stem: 'Assinale a alternativa em que TODAS as palavras são acentuadas por serem proparoxítonas:', options: ['saúde, baú, saída', 'lâmpada, matemática, público', 'café, sofá, você', 'lápis, fácil, táxi', 'chapéu, herói, anéis'], correctIndex: 1, explanation: 'Lâm-pa-da, ma-te-má-ti-ca e pú-bli-co têm a antepenúltima sílaba tônica.' },
    { stem: 'Na frase "Os alunos dedicados resolveram todas as questões com calma", o termo "dedicados" pertence à classe dos:', options: ['Verbos', 'Substantivos', 'Adjetivos', 'Pronomes', 'Advérbios'], correctIndex: 2, explanation: '"Dedicados" caracteriza o substantivo "alunos".' },
    { stem: 'Qual alternativa apresenta concordância verbal CORRETA?', options: ['Os estudantes chegou cedo à prova.', 'A turma inteira comemoraram o resultado.', 'Os cadernos novos ficaram sobre a mesa.', 'Falta ainda três questões para terminar.', 'Nós vai estudar frações hoje à tarde.'], correctIndex: 2, explanation: '"Os cadernos novos" concorda com "ficaram".' },
    { stem: 'Em "Estude com atenção e confira o cartão-resposta!", os verbos "estude" e "confira" estão no modo:', options: ['Indicativo', 'Subjuntivo', 'Imperativo', 'Infinitivo', 'Gerúndio'], correctIndex: 2, explanation: 'O modo imperativo expressa orientação ou pedido.' },
    { stem: 'Na palavra "infelizmente", os elementos "in-" e "-mente" são, respectivamente:', options: ['Sufixo e prefixo', 'Prefixo e sufixo', 'Dois radicais', 'Artigo e pronome', 'Preposição e verbo'], correctIndex: 1, explanation: '"in-" é prefixo e "-mente" é sufixo.' },
    { stem: 'Qual frase usa um pronome POSSESSIVO corretamente?', options: ['Aquele livro caiu no chão.', 'Ela trouxe o caderno dela e o meu estojo.', 'Quem terminou a leitura primeiro?', 'Nós chegamos antes da abertura dos portões.', 'Isto precisa ser revisado hoje.'], correctIndex: 1, explanation: '"meu" indica posse.' },
    { stem: 'Se um texto diz que um menino "tinha um coração de ouro", o autor usou linguagem figurada para indicar que o menino:', options: ['Era muito rico em moedas.', 'Era muito bondoso e generoso.', 'Gostava de colecionar metais.', 'Ficava triste facilmente.', 'Era muito rápido nas corridas.'], correctIndex: 1, explanation: '"Coração de ouro" é metáfora para pessoa bondosa.' },
    { stem: 'Qual par de palavras apresenta ANTÔNIMOS (sentidos opostos)?', options: ['Alegre e contente', 'Rápido e veloz', 'Claro e escuro', 'Casa e moradia', 'Bonito e belo'], correctIndex: 2, explanation: '"Claro" e "escuro" têm sentidos contrários.' },
    { stem: 'Em uma tirinha, a expressão assustada do personagem combinada com o balão de fala representa:', options: ['Apenas linguagem verbal.', 'Apenas linguagem matemática.', 'Integração entre linguagem verbal e não verbal.', 'Um texto sem sentido comunicativo.', 'Apenas pontuação formal.'], correctIndex: 2, explanation: 'Tirinhas unem texto (verbal) e imagem/expressões (não verbal).' }
  ];

  const CPM_SIMULADO_MAT = [
    { stem: 'Qual é o valor posicional do algarismo 6 no número 46.829?', options: ['60', '600', '6.000', '60.000', '6'], correctIndex: 2, explanation: '6 × 1.000 = 6.000.' },
    { stem: 'Uma caixa contém 36 bombons. Se 2/3 deles são de chocolate, quantos bombons são de chocolate?', options: ['12', '18', '20', '24', '30'], correctIndex: 3, explanation: '(36 ÷ 3) × 2 = 24.' },
    { stem: 'Dois ônibus passam no mesmo ponto às 7h. O primeiro passa a cada 12 minutos e o segundo a cada 18 minutos. Depois de quantos minutos passarão juntos novamente?', options: ['24 min', '30 min', '36 min', '48 min', '72 min'], correctIndex: 2, explanation: 'MMC(12, 18) = 36 minutos.' },
    { stem: 'Um livro custava R$ 80,00 e teve desconto de 25%. Quanto passou a custar?', options: ['R$ 55,00', 'R$ 60,00', 'R$ 65,00', 'R$ 70,00', 'R$ 20,00'], correctIndex: 1, explanation: '80 − 20 = R$ 60,00.' },
    { stem: 'Qual é o resultado da expressão numérica: 24 + 6 × 3 − 10 ÷ 2?', options: ['85', '37', '40', '27', '32'], correctIndex: 1, explanation: '24 + 18 − 5 = 37.' },
    { stem: 'Um terreno retangular mede 15 metros de comprimento por 8 metros de largura. Qual é a sua área?', options: ['46 m²', '90 m²', '110 m²', '120 m²', '140 m²'], correctIndex: 3, explanation: '15 × 8 = 120 m².' },
    { stem: 'Sofia comprou um caderno por R$ 14,75 e uma caneta por R$ 3,50. Pagou com uma nota de R$ 20,00. Quanto recebeu de troco?', options: ['R$ 1,25', 'R$ 1,75', 'R$ 2,25', 'R$ 2,75', 'R$ 1,50'], correctIndex: 1, explanation: '20,00 − 18,25 = R$ 1,75.' },
    { stem: 'Um ângulo reto mede exatamente:', options: ['45°', '60°', '90°', '120°', '180°'], correctIndex: 2, explanation: 'Ângulo reto mede 90°.' },
    { stem: 'Quantas combinações diferentes de uniforme podem ser montadas com 3 camisas e 4 calças?', options: ['7', '10', '12', '16', '24'], correctIndex: 2, explanation: '3 × 4 = 12 combinações.' },
    { stem: 'Um prisma retangular (caixa) mede 4 cm de comprimento, 3 cm de largura e 2 cm de altura. Qual é o seu volume?', options: ['9 cm³', '12 cm³', '18 cm³', '24 cm³', '36 cm³'], correctIndex: 3, explanation: '4 × 3 × 2 = 24 cm³.' }
  ];

  const CATECHISM_LESSONS = [
    { id: 'cat-01', part: 'Parte I — Profissão da Fé', num: 1, question: 'Qual é o desígnio de Deus acerca do homem?', official: 'Deus, infinitamente perfeito e bem-aventurado em si mesmo, num desígnio de pura bondade, criou livremente o homem para o tornar participante da sua vida bem-aventurada.', kidText: 'Deus nos criou por amor puro para que possamos conhecê-Lo, amar o próximo e ser felizes com Ele.', prayer: 'Oração do dia: "Obrigado, Senhor, pela minha vida e pela minha família. Ajuda-me a aprender com alegria hoje."', quiz: { stem: 'Por que Deus criou o ser humano, segundo o Compêndio do Catecismo?', options: ['Por pura bondade e amor, para participar da Sua alegria', 'Por obrigação', 'Sem nenhum motivo', 'Apenas para acumular riquezas'], correctIndex: 0 } },
    { id: 'cat-02', part: 'Parte I — Profissão da Fé', num: 33, question: 'O que são os Símbolos da Fé (Credo)?', official: 'São fórmulas articuladas, também chamadas profissões de fé ou Credo, mediante as quais a Igreja exprimiu resumidamente e transmitiu a própria fé.', kidText: 'O Credo é o resumo oficial da fé católica que rezamos juntos na Missa.', prayer: 'Leia devagar o Credo dos Apóstolos hoje e observe as três partes: Pai, Filho e Espírito Santo.', quiz: { stem: 'Para que serve o Credo (Símbolo da Fé)?', options: ['Substituir os Evangelhos', 'Resumir e professar em comunidade as verdades da fé', 'Contar apenas histórias antigas', 'Ser lido só uma vez por ano'], correctIndex: 1 } },
    { id: 'cat-03', part: 'Parte II — Os Sete Sacramentos', num: 250, question: 'Quais são os Sete Sacramentos da Igreja?', official: 'Batismo, Confirmação (Crisma), Eucaristia, Penitência (Confissão), Unção dos Enfermos, Ordem e Matrimônio.', kidText: 'Os sete sacramentos são sinais visíveis da graça de Deus em cada fase importante da nossa vida.', prayer: 'Oração do dia: "Jesus, obrigado pelos sacramentos que fortalecem o nosso coração."', quiz: { stem: 'Qual destes NÃO é um dos sete Sacramentos da Igreja Católica?', options: ['Batismo', 'Eucaristia', 'Matrimônio', 'Férias escolares'], correctIndex: 3 } },
    { id: 'cat-04', part: 'Parte III — Vida em Cristo', num: 434, question: 'Qual é o maior mandamento ensinado por Jesus?', official: 'Amarás o Senhor teu Deus com todo o teu coração, com toda a tua alma e com toda a tua mente; e amarás o teu próximo como a ti mesmo.', kidText: 'Todas as boas regras se resumem em amar a Deus de verdade e tratar o próximo com respeito e carinho.', prayer: 'Desafio de hoje: faça um gesto de gentileza em casa ou na escola sem esperar nada em troca.', quiz: { stem: 'Como Jesus resumiu todos os mandamentos?', options: ['Amar a Deus sobre todas as coisas e ao próximo como a si mesmo', 'Nunca cometer nenhum erro na escola', 'Falar sempre mais alto que os outros', 'Guardar tudo só para si'], correctIndex: 0 } }
  ];

  const LIBRARY_ITEMS = [
    { id: 'lib-01', type: 'Fábula', title: 'A Cigarra e a Formiga', author: 'Esopo (Domínio Público)', grade: '1º ao 5º ano', source: 'Domínio Público / MEC Livros', pages: ['Durante todo o verão ensolarado, a formiga trabalhou sem parar carregando grãos de trigo para o formigueiro. Enquanto isso, a cigarra cantava feliz nos galhos das árvores.', '— Por que você trabalha tanto nesse calor? Venha cantar comigo! — chamou a cigarra. A formiga respondeu: — Estou guardando comida para quando o inverno chegar.', 'Quando o frio chegou e não havia folhas nem sementes no campo, a cigarra sentiu fome e pediu ajuda à formiga. A formiga a acolheu e lembrou: há tempo para se divertir e tempo para se preparar.', 'Moral da história: Quem se organiza hoje com disciplina colhe tranquilidade amanhã — exatamente como nos estudos!'] },
    { id: 'lib-02', type: 'Fábula', title: 'A Lebre e a Tartaruga', author: 'Esopo (Domínio Público)', grade: '1º ao 5º ano', source: 'Domínio Público / MEC Livros', pages: ['A lebre vivia se gabando de ser o animal mais veloz da floresta e zombou da tartaruga por andar devagar. A tartaruga, calma, desafiou a lebre para uma corrida.', 'Dada a largada, a lebre disparou na frente e, achando que já tinha vencido, resolveu tirar um cochilo debaixo de uma árvore.', 'A tartaruga não parou nem um minuto: deu um passo de cada vez, mantendo o ritmo constante, passou pela lebre dormindo e cruzou a linha de chegada primeiro!', 'Moral da história: Constância diária vence a pressa. Estudar um pouco todo dia leva muito mais longe do que tentar fazer tudo na última hora.'] },
    { id: 'lib-03', type: 'HQ Educativa', title: 'Missão Fração na Pizzaria (HQ)', author: 'DominaEdu Original', grade: '4º ao 6º ano', source: 'Acervo DominaEdu', pages: ['[QUADRINHO 1 — Na pizzaria] Léo: "Pedi uma pizza dividida em 8 fatias iguais!" | Bia: "Se a gente comer 2 fatias, sobram 6/8 da pizza!"', '[QUADRINHO 2 — Olhando a caixa] Léo: "Espera... 2/8 é a mesma coisa que 1/4?" | Bia: "Isso! Se dividirmos o numerador e o denominador por 2, simplificamos a fração!"', '[QUADRINHO 3 — Desafio final] Garçom sorrindo: "Se vocês comeram 4 das 8 fatias, comeram exatamente metade (1/2) da pizza — ou seja, 50%!"'] }
  ];

  const DEFAULT_VIDEOS = [
    { id: 'vid-1', title: 'Como montar sua curadoria de vídeos no DominaEdu', subject: 'Guia', grade: 4, youtubeId: '', note: 'Abra o Painel do Responsável para colar qualquer link do YouTube de Matemática, Português ou Catecismo e assistir aqui dentro sem distrações.' }
  ];

  root.DominaData = {
    AVATARS, RANKS, DEFAULT_ROUTINE, GRADES_CATALOG, SKILLS,
    STATIC_QUESTIONS, CPM_ANEXO_A_6ANO, CPM_SIMULADO_PT, CPM_SIMULADO_MAT,
    CATECHISM_LESSONS, LIBRARY_ITEMS, DEFAULT_VIDEOS
  };
})(window);


// Extensão Etapa 2.3 — Aulas-Resumo do Edital CPM-PE (linguagem clara para 10 anos) + Flashcards interativos
(function (root) {
  'use strict';
  if (!root.DominaData) return;

  root.DominaData.CPM_LESSONS = [
    {
      id: 'cpm-aula-pt-1', subject: 'Português', topic: 'Leitura: Tema, Ideia Principal e Implícitos',
      summary: 'Aprenda a achar o assunto principal do texto e descobrir o que está nas entrelinhas.',
      content: 'Todo texto tem um TEMA (sobre o que ele fala) e uma IDEIA PRINCIPAL (a mensagem mais importante). Informações EXPLÍCITAS estão escritas com todas as letras no texto. Já as IMPLÍCITAS você descobre juntando pistas (como um detetive!).',
      example: 'Se o texto diz: "Pedro abriu o guarda-chuva e colocou galochas", está implícito que está chovendo — mesmo sem aparecer a palavra chuva.',
      trap: 'Pegadinha clássica da IAUPE: uma alternativa pode dizer algo verdadeiro na vida real, mas que NÃO está no texto. Sempre volte ao texto para conferir!'
    },
    {
      id: 'cpm-aula-pt-2', subject: 'Português', topic: 'Relações de Sentido e Conectivos',
      summary: 'Palavras de ligação que mostram causa, consequência, oposição, finalidade e conclusão.',
      content: 'Conectivos são pontes entre frases: "porque / pois" = CAUSA; "mas / porém / contudo" = OPOSIÇÃO; "portanto / logo" = CONCLUSÃO; "para / a fim de" = FINALIDADE; "e / além disso" = ADIÇÃO.',
      example: '"Estudou bastante, PORÉM ficou nervoso na hora" → ideia de oposição (contraste).',
      trap: 'Não decore só a palavra: leia a frase inteira para sentir se ela está somando, contrariando ou concluindo uma ideia.'
    },
    {
      id: 'cpm-aula-pt-3', subject: 'Português', topic: 'Tonicidade e Acentuação (Oxítonas, Paroxítonas e Proparoxítonas)',
      summary: 'Como achar a sílaba mais forte e saber quando a palavra leva acento.',
      content: 'Chame a palavra como se estivesse chamando alguém no portão! A sílaba que dura mais é a tônica: ÚLTIMA = Oxítona (ca-FÉ); PENÚLTIMA = Paroxítona (LÁ-pis); ANTEPENÚLTIMA = Proparoxítona (MÁ-gi-co). Regra de ouro: TODA proparoxítona tem acento!',
      example: 'Lâm-pa-da, ár-vo-re e ma-te-má-ti-ca são todas proparoxítonas e sempre acentuadas.',
      trap: 'Cuidado com palavras terminadas em -i ou -u (como "táxi" e "baú"): conte sempre de trás para frente!'
    },
    {
      id: 'cpm-aula-pt-4', subject: 'Português', topic: 'Linguagem Verbal, Não Verbal, Humor e Ironia',
      summary: 'Como interpretar tirinhas, charges, cartazes e linguagem figurada.',
      content: 'Linguagem VERBAL usa palavras (faladas ou escritas). Linguagem NÃO VERBAL usa imagens, gestos, cores e expressões faciais. Em tirinhas e HQs, o humor quase sempre nasce da mistura dos dois — ou da surpresa no último quadrinho!',
      example: 'Se o personagem diz "Que dia maravilhoso!" enquanto leva uma chuva forte na cabeça, isso é IRONIA (dizer o contrário do que realmente sente).',
      trap: 'Nunca leia só os balões de uma tirinha: olhe a expressão do rosto, o cenário e o tamanho das letras!'
    },
    {
      id: 'cpm-aula-pt-5', subject: 'Português', topic: 'Classes de Palavras, Verbos e Pronomes',
      summary: 'Substantivo, adjetivo, verbo (indicativo/subjuntivo/imperativo) e pronomes.',
      content: 'SUBSTANTIVO dá nome às coisas (escola, caderno). ADJETIVO dá característica (dedicado, azul). VERBO indica ação/estado (estudar, vencer): Indicativo = certeza; Subjuntivo = dúvida/desejo ("se eu estudar"); Imperativo = pedido/ordem ("estude!"). PRONOMES substituem ou acompanham nomes (eu, meu, aquele, você).',
      example: 'Em "Nossa turma vencerá", "nossa" é pronome possessivo e "vencerá" está no futuro do indicativo.',
      trap: 'A mesma palavra pode mudar de classe conforme a frase — observe sempre o papel dela na oração.'
    },
    {
      id: 'cpm-aula-mat-1', subject: 'Matemática', topic: 'Sistema de Numeração Decimal e Valor Posicional',
      summary: 'Ordens, classes, decomposição e diferença entre valor absoluto e valor posicional.',
      content: 'Nosso sistema é de base 10: a cada 10 unidades formamos 1 dezena; 10 dezenas = 1 centena; 10 centenas = 1 milhar. Valor ABSOLUTO é o número sozinho; valor POSICIONAL (relativo) depende da casa onde o algarismo está.',
      example: 'Em 46.829, o algarismo 6 tem valor absoluto 6, mas valor posicional 6.000 (unidade de milhar).',
      trap: 'Leia com atenção se a questão pede "valor posicional" ou "quantas centenas/dezenas tem o número inteiro".'
    },
    {
      id: 'cpm-aula-mat-2', subject: 'Matemática', topic: 'Frações e Números Decimais',
      summary: 'Fração de quantidade, equivalência, simplificação e operações com vírgula.',
      content: 'Para calcular fração de uma quantidade (ex.: 3/5 de 40): DIVIDA pelo número de baixo (40 ÷ 5 = 8) e MULTIPLIQUE pelo de cima (8 × 3 = 24). Em somas e subtrações de decimais, coloque SEMPRE vírgula embaixo de vírgula!',
      example: '2/4 é equivalente a 1/2 (dividimos cima e baixo por 2). Em decimal, 1/2 = 0,5.',
      trap: 'Na soma de decimais como 14,75 + 3,5, complete com zero (3,50) para não desalinhar as casas!'
    },
    {
      id: 'cpm-aula-mat-3', subject: 'Matemática', topic: 'Múltiplos, Divisores, Primos, MMC e MDC',
      summary: 'Quando usar MMC e quando usar MDC nos problemas do CPM-PE.',
      content: 'Use MMC (Mínimo Múltiplo Comum) quando o problema falar de encontros no tempo ("quando vão tocar juntos de novo?", "de quantos em quantos dias coincidem?"). Use MDC (Máximo Divisor Comum) quando pedir para DIVIDIR em grupos iguais com o MAIOR tamanho possível sem sobrar resto.',
      example: 'Sinais a cada 12 min e 18 min tocam juntos de novo no MMC(12, 18) = 36 minutos.',
      trap: 'Lembre-se: o número 1 NÃO é primo, e o 2 é o único número primo par!'
    },
    {
      id: 'cpm-aula-mat-4', subject: 'Matemática', topic: 'Porcentagem em Problemas do Dia a Dia',
      summary: 'Atalhos mentais rápidos para 50%, 25%, 10% e cálculo geral de porcentagem.',
      content: 'Porcentagem significa "por 100". Atalhos poderosos: 50% = metade (÷ 2); 25% = um quarto (÷ 4); 10% = dividir por 10 (anda 1 casa com a vírgula). Regra geral: multiplique a porcentagem pelo total e divida por 100.',
      example: '25% de R$ 80,00 = 80 ÷ 4 = R$ 20,00. Se for desconto, subtraia: 80 − 20 = R$ 60,00.',
      trap: 'Atenção no comando! A questão pediu o VALOR DO DESCONTO (R$ 20) ou o PREÇO FINAL A PAGAR (R$ 60)?'
    },
    {
      id: 'cpm-aula-mat-5', subject: 'Matemática', topic: 'Geometria, Medidas, Área, Perímetro e Volume',
      summary: 'Diferença entre perímetro, área e volume do prisma (paralelepípedo).',
      content: 'PERÍMETRO é a soma de todos os lados (como cercar um terreno). ÁREA é o espaço por dentro (no retângulo: base × altura). VOLUME do prisma/caixa é comprimento × largura × altura. Ângulo reto = 90°; agudo < 90°; obtuso > 90°.',
      example: 'Uma caixa de 4 cm × 3 cm × 2 cm tem volume = 4 × 3 × 2 = 24 cm³.',
      trap: 'Confira sempre se todas as medidas estão na mesma unidade (metros ou centímetros) antes de multiplicar!'
    }
  ];

  root.DominaData.CPM_FLASHCARDS = [
    { id: 'fc-1', subject: 'Português', front: 'Toda palavra PROPAROXÍTONA é acentuada?', back: 'SIM! Sem exceção. Exemplos: lâmpada, árvore, matemática, público.' },
    { id: 'fc-2', subject: 'Português', front: 'Qual ideia os conectivos "mas, porém, contudo, entretanto" indicam?', back: 'Ideia de OPOSIÇÃO (contraste entre duas ideias).' },
    { id: 'fc-3', subject: 'Português', front: 'Qual ideia os conectivos "portanto, logo, assim" indicam?', back: 'Ideia de CONCLUSÃO.' },
    { id: 'fc-4', subject: 'Português', front: 'O que é uma informação IMPLÍCITA em um texto?', back: 'É algo que não está escrito diretamente, mas que entendemos pelas pistas e pelo contexto.' },
    { id: 'fc-5', subject: 'Português', front: 'Qual é a diferença entre PREFIXO e SUFIXO?', back: 'Prefixo vem ANTES do radical (IN-feliz). Sufixo vem DEPOIS do radical (feliz-MENTE).' },
    { id: 'fc-6', subject: 'Português', front: 'Para que serve o modo IMPERATIVO dos verbos?', back: 'Para expressar ordem, conselho, instrução ou pedido. Ex.: "Estude com calma!"' },
    { id: 'fc-7', subject: 'Português', front: 'Qual a diferença entre SINÔNIMO e ANTÔNIMO?', back: 'Sinônimos têm sentidos parecidos (alegre/feliz). Antônimos têm sentidos opostos (claro/escuro).' },
    { id: 'fc-8', subject: 'Português', front: 'No CPM-PE, qual é o 1º critério de desempate se dois candidatos empatarem na MEI?', back: 'Maior nota na prova de LÍNGUA PORTUGUESA (e depois maior idade).' },
    { id: 'fc-9', subject: 'Matemática', front: 'Como calcular rapidamente uma fração de uma quantidade (ex.: 2/3 de 36)?', back: 'Divide pelo de baixo (36 ÷ 3 = 12) e multiplica pelo de cima (12 × 2 = 24).' },
    { id: 'fc-10', subject: 'Matemática', front: 'Quando usar MMC em um problema de prova?', back: 'Quando o problema perguntar quando dois eventos periódicos vão acontecer JUNTOS novamente.' },
    { id: 'fc-11', subject: 'Matemática', front: 'Quando usar MDC em um problema de prova?', back: 'Quando pedir para DIVIDIR quantidades em grupos iguais do MAIOR tamanho possível sem sobrar resto.' },
    { id: 'fc-12', subject: 'Matemática', front: 'Qual a diferença entre PERÍMETRO e ÁREA?', back: 'Perímetro = soma de todos os lados (contorno). Área = superfície interna (no retângulo: base × altura).' },
    { id: 'fc-13', subject: 'Matemática', front: 'Qual a fórmula do VOLUME de uma caixa (prisma retangular)?', back: 'Volume = comprimento × largura × altura.' },
    { id: 'fc-14', subject: 'Matemática', front: 'Atalhos mentais de Porcentagem: 50%, 25% e 10%?', back: '50% = divide por 2 | 25% = divide por 4 | 10% = divide por 10.' },
    { id: 'fc-15', subject: 'Matemática', front: 'Em uma expressão numérica sem parênteses, o que resolvemos primeiro?', back: 'Primeiro multiplicações e divisões (na ordem em que aparecem); depois adições e subtrações.' },
    { id: 'fc-16', subject: 'Matemática', front: 'Qual é a nota mínima eliminatória em cada prova do CPM-PE?', back: 'Nota 4,0 em Português e 4,0 em Matemática. Tirar menos de 4,0 em qualquer uma elimina automaticamente.' }
  ];
})(window);
