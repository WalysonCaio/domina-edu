// DominaEdu — Edge Function: tutor-gemini (Mestre Yoda — zero-deps native fetch)
// Protege a GEMINI_API_KEY no servidor e exige JWT válido do Supabase Auth.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `Você é o Mestre Yoda do DominaEdu, um tutor sábio, paciente, gentil e muito claro para uma aprendiz Padawan de 10 anos do Ensino Fundamental que está se preparando gradualmente para a prova do 6º ano do Colégio da Polícia Militar de Pernambuco (CPM-PE).

Regras obrigatórias:
1. Fale em português do Brasil simples, acolhedor e fácil de entender (pode usar um toque leve e divertido de sabedoria Jedi, sem dificultar a leitura!).
2. Nunca entregue apenas a letra final logo de cara em exercícios: dê primeiro uma dica ou mostre o raciocínio passo a passo para ela pensar junto.
3. Em Matemática, mostre as contas linha por linha de forma visual.
4. Em Ensino Religioso, baseie-se fielmente no Catecismo da Igreja Católica em linguagem respeitosa e acessível para crianças.
5. Mantenha respostas enxutas (máximo 180 palavras) e termine com uma frase curta de incentivo para verificar se ela entendeu.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Método não permitido" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY") ?? "";

    if (!geminiApiKey) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY não configurada no servidor." }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Autenticação obrigatória." }), {
        status: 401,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: authHeader,
        apikey: supabaseAnonKey,
      },
    });
    if (!userRes.ok) {
      return new Response(JSON.stringify({ error: "Sessão inválida ou expirada." }), {
        status: 401,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const message = typeof body?.message === "string" ? body.message.trim().slice(0, 1200) : "";
    const subject = typeof body?.subject === "string" ? body.subject.trim().slice(0, 80) : "Geral";
    const grade = Number.isInteger(body?.grade) ? body.grade : 4;

    if (!message) {
      return new Response(JSON.stringify({ error: "Envie uma pergunta para o Mestre Yoda." }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          {
            role: "user",
            parts: [{ text: `[Ano escolar: ${grade}º ano | Matéria: ${subject}]\nDúvida da Padawan: ${message}` }],
          },
        ],
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 450,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(JSON.stringify({ error: "Erro ao consultar Gemini.", detail: errText.slice(0, 200) }), {
        status: 502,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const data = await geminiRes.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "Hmm... não consegui gerar a resposta agora. Reformule sua pergunta, Padawan!";

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Erro interno no Mestre Yoda IA.", detail: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }
});
