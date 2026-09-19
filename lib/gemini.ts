import { z } from "zod";
import { requireLogin } from "./auth";
import { searchAdminSchedules } from "./db-schedule";
import { getSaoPauloNow } from "./date-utils";
import type { ParsedDayPlan } from "./schedule-parser";

const GEMINI_MODEL = "gemini-3.6-flash";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

async function formatGeminiApiError(response: Response, context?: string): Promise<string> {
  let detail = "";
  try {
    const errJson = await response.json();
    if (errJson.error?.message) {
      detail = ` Detalhes do Google: "${errJson.error.message}"`;
    }
  } catch {
    // Falha ao ler JSON
  }

  const prefix = context ? `${context}: ` : "";

  if (response.status === 401 || response.status === 403) {
    return `${prefix}Chave de API inválida ou sem permissão (HTTP ${response.status}). Verifique se a GEMINI_API_KEY no arquivo .env.local está correta.${detail}`;
  }

  if (response.status === 404) {
    return `${prefix}Modelo ou endpoint não encontrado (HTTP 404). O modelo '${GEMINI_MODEL}' não está disponível ou foi descontinuado para esta chave.${detail}`;
  }

  if (response.status === 429) {
    return `${prefix}Limite de requisições excedido na API do Gemini (HTTP 429 - Quota/Rate limit). Aguarde alguns instantes e tente novamente.${detail}`;
  }

  return `${prefix}A API do Gemini retornou erro HTTP ${response.status}.${detail || " Tente novamente mais tarde."}`;
}

import type { ProposedAppointment } from "./schedule-parser";

export const proposedAppointmentSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato YYYY-MM-DD"),
  dayLabel: z.string().min(1),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário de início deve ser HH:mm"),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário de término deve ser HH:mm"),
  clientName: z.string().min(1),
  serviceName: z.string().min(1),
  status: z.enum(["booked", "blocked"]).default("booked"),
  notes: z.string().optional(),
});

export type ChatAiResult =
  | { success: true; type: "plan"; appointments: ProposedAppointment[] }
  | { success: true; type: "answer"; text: string }
  | { success: false; error: string };

const TOOLS_DECLARATION = [
  {
    function_declarations: [
      {
        name: "consultar_agenda",
        description:
          "Consulta os atendimentos já cadastrados da Flávia em um intervalo de datas (limite máximo de 90 dias). Retorna quem ela atende, horário, serviço e status.",
        parameters: {
          type: "OBJECT",
          properties: {
            data_inicio: {
              type: "STRING",
              description: "Data inicial no formato YYYY-MM-DD",
            },
            data_fim: {
              type: "STRING",
              description: "Data final no formato YYYY-MM-DD",
            },
          },
          required: ["data_inicio", "data_fim"],
        },
      },
      {
        name: "propor_horarios",
        description:
          "Estrutura e propõe um ou mais atendimentos completos na agenda da Flávia para revisão humana antes de salvar. Cada atendimento é uma unidade contínua.",
        parameters: {
          type: "OBJECT",
          properties: {
            atendimentos: {
              type: "ARRAY",
              description: "Lista de atendimentos completos a agendar",
              items: {
                type: "OBJECT",
                properties: {
                  date: {
                    type: "STRING",
                    description: "Data no formato YYYY-MM-DD",
                  },
                  dayLabel: {
                    type: "STRING",
                    description: "Nome amigável do dia da semana e data. Ex: Quarta-feira (30/09)",
                  },
                  startTime: {
                    type: "STRING",
                    description: "Horário de início no formato HH:mm (ex: 13:00)",
                  },
                  endTime: {
                    type: "STRING",
                    description: "Horário de término no formato HH:mm (ex: 15:30)",
                  },
                  clientName: {
                    type: "STRING",
                    description: "Nome real da cliente (ex: Laura). NUNCA use 'mim' ou pronomes.",
                  },
                  serviceName: {
                    type: "STRING",
                    description: "Serviço solicitado (ex: Volume Russo, Extensão Fox)",
                  },
                  status: {
                    type: "STRING",
                    enum: ["booked", "blocked"],
                    description: "booked para atendimento com cliente, blocked para bloqueio de agenda",
                  },
                  notes: {
                    type: "STRING",
                    description: "Observações do atendimento",
                  },
                },
                required: ["date", "dayLabel", "startTime", "endTime", "clientName", "serviceName"],
              },
            },
          },
          required: ["atendimentos"],
        },
      },
    ],
  },
];

export async function processChatWithGemini(userMessage: string): Promise<ChatAiResult> {
  await requireLogin();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return {
      success: false,
      error: "A chave GEMINI_API_KEY não está configurada no servidor (.env.local).",
    };
  }

  const now = getSaoPauloNow();

  const systemInstruction = `Você é a assistente inteligente oficial do Flavia Beauty Studio (São Paulo - Brasil).
Data e hora atual de referência: ${now.dateStr} às ${now.timeStr} (Horário de São Paulo / América).

Você tem 3 diretrizes fundamentais:
1. CONSULTA DE AGENDA (Dúvidas/Perguntas):
   - Se a Flávia perguntar sobre agendamentos existentes (ex: "quem eu atendo na terça?", "quantos atendimentos tenho essa semana?", "tenho horário livre amanhã?"), chame OBRIGATORIAMENTE a ferramenta 'consultar_agenda'.
   - Com os dados retornados, responda de forma clara, educada, amigável e em português brasileiro.
2. CADASTRO DE HORÁRIOS:
   - Se a Flávia estiver informando novos horários/atendimentos para a agenda (ex: "agenda para mim Cliente Laura no dia 30/09/2026 das 13:00 as 15:30 vai ser volume russo", "quarta atendo a Carla das 14h às 15h30"), estruture cada atendimento como UMA UNIDADE com início e término e chame OBRIGATORIAMENTE a ferramenta 'propor_horarios'.
   - REGRA CRÍTICA PARA NOME DA CLIENTE:
     * Identifique com atenção o nome real da cliente.
     * NUNCA use pronomes reflexivos ou termos coloquiais como 'mim', 'para mim', 'pra mim', 'minha cliente', 'uma cliente'.
     * Em expressões como "agenda para mim Cliente Laura", o nome da cliente é apenas "Laura".
     * Se nenhum nome próprio for mencionado, use "Cliente".
   - REGRA DE HORÁRIO:
     * Preserve o horário de início (startTime) e de fim (endTime) contínuos informados. Não fatie em pedaços de 30 minutos.
     * Se apenas um horário for informado sem término (ex: "às 14:00"), defina término como 1h após (15:00).
3. CANCELAMENTOS / REMARCAÇÕES / ALTERAÇÕES (FORA DE ESCOPO):
   - Você NÃO pode cancelar, desmarcar ou alterar agendamentos existentes.
   - Se a Flávia pedir isso, NÃO chame nenhuma ferramenta. Responda educadamente em texto informando que o assistente ainda não realiza cancelamentos ou alterações, e que ela pode fazer isso diretamente clicando nos botões de excluir/editar no card do atendimento.`;

  const requestUrl = `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const contents: Array<Record<string, unknown>> = [
    {
      role: "user",
      parts: [{ text: userMessage.trim() }],
    },
  ];

  try {
    const response = await fetch(requestUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        tools: TOOLS_DECLARATION,
        generationConfig: {
          temperature: 0.2,
        },
      }),
      signal: AbortSignal.timeout(20000), // 20s timeout
    });

    if (!response.ok) {
      const errorMsg = await formatGeminiApiError(response);
      console.error("Erro retornado pela API do Gemini:", response.status, errorMsg);
      return {
        success: false,
        error: errorMsg,
      };
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts || [];

    // Procura por chamada de função
    const functionCallPart = parts.find((p: Record<string, unknown>) => "functionCall" in p);

    if (functionCallPart && functionCallPart.functionCall) {
      const { name, args } = functionCallPart.functionCall;

      // 1. Caso a IA tenha estruturado um plano de horários
      if (name === "propor_horarios") {
        const rawAtendimentos = (args as { atendimentos?: unknown })?.atendimentos;
        const parseResult = z.array(proposedAppointmentSchema).safeParse(rawAtendimentos);
        if (parseResult.success) {
          return { success: true, type: "plan", appointments: parseResult.data };
        }
        return {
          success: false,
          error: "A IA tentou propor os atendimentos, mas a formatação das datas ou horários foi inválida.",
        };
      }

      // 2. Caso a IA queira consultar a agenda para responder uma dúvida
      if (name === "consultar_agenda") {
        const rawArgs = args as { data_inicio?: string; data_fim?: string };
        const startDate = rawArgs.data_inicio || now.dateStr;
        const endDate = rawArgs.data_fim || startDate;

        // Limite de segurança de 90 dias por consulta
        const d1 = new Date(startDate);
        const d2 = new Date(endDate);
        const diffTime = Math.abs(d2.getTime() - d1.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let queryResult: unknown;
        if (diffDays > 90) {
          queryResult = {
            aviso: "O período solicitado é superior ao limite máximo de 90 dias por consulta. Por favor, quebre a pergunta em períodos menores.",
          };
        } else {
          try {
            queryResult = await searchAdminSchedules({ startDate, endDate });
          } catch (queryErr) {
            const msg = queryErr instanceof Error ? queryErr.message : "Falha ao consultar banco.";
            queryResult = { erro: msg };
          }
        }

        // Envia o resultado da consulta de volta para o Gemini gerar a resposta em linguagem natural
        // Preserva os parts originais (incluindo thoughtSignature do modelo 3.x)
        const secondContents = [
          ...contents,
          {
            role: "model",
            parts: candidate?.content?.parts || [{ functionCall: functionCallPart.functionCall }],
          },
          {
            role: "user",
            parts: [
              {
                functionResponse: {
                  name: "consultar_agenda",
                  response: { resultado: queryResult },
                },
              },
            ],
          },
        ];

        const secondResponse = await fetch(requestUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents: secondContents,
            tools: TOOLS_DECLARATION,
            generationConfig: { temperature: 0.2 },
          }),
          signal: AbortSignal.timeout(20000),
        });

        if (!secondResponse.ok) {
          const secondError = await formatGeminiApiError(secondResponse, "Falha na resposta da consulta");
          return {
            success: false,
            error: secondError,
          };
        }

        const secondData = await secondResponse.json();
        const secondText = secondData.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("")
          .trim();

        return {
          success: true,
          type: "answer",
          text: secondText || "Não foi possível formular uma resposta.",
        };
      }
    }

    // Se respondeu diretamente em texto (ex: recusa de cancelamento ou dúvida geral)
    const textAnswer = parts
      .map((p: { text?: string }) => p.text || "")
      .join("")
      .trim();

    if (textAnswer) {
      return { success: true, type: "answer", text: textAnswer };
    }

    return {
      success: false,
      error: "O assistente não conseguiu entender o pedido. Tente reescrever de forma mais específica.",
    };
  } catch (err) {
    console.error("Erro na comunicação com o Gemini:", err);
    return {
      success: false,
      error: "Não foi possível conectar à API do Gemini no momento. Verifique sua conexão e tente novamente.",
    };
  }
}
