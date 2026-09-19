import { z } from "zod";

/**
 * Função de sanitização de texto para prevenir injeção de scripts (XSS)
 * e remover caracteres de controle indesejados.
 */
export function sanitizeText(value: string | null | undefined, maxLength: number = 200): string {
  if (!value) return "";
  return value
    .replace(/[<>]/g, "") // Remove tags HTML
    .replace(/javascript:/gi, "") // Remove protocolos maliciosos
    .trim()
    .slice(0, maxLength);
}

// Regex para formato de data YYYY-MM-DD
const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// Regex para horário no formato HH:mm (24 horas)
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const dateStringSchema = z
  .string()
  .regex(DATE_REGEX, { message: "Data inválida. Use o formato AAAA-MM-DD." });

export const timeSlotSchema = z
  .string()
  .regex(TIME_REGEX, { message: "Horário inválido. Use o formato HH:mm." });

export const slotStatusSchema = z.enum(["available", "booked", "blocked"], {
  message: "Status inválido. Deve ser 'available', 'booked' ou 'blocked'.",
});

export const scheduleUpdateSchema = z.object({
  date: dateStringSchema,
  timeSlot: timeSlotSchema,
  status: slotStatusSchema,
  clientName: z
    .string()
    .max(150, "O nome do cliente deve ter no máximo 150 caracteres.")
    .optional()
    .transform((val) => (val ? sanitizeText(val, 150) : undefined)),
  clientPhone: z
    .string()
    .max(30, "Telefone inválido.")
    .optional()
    .transform((val) => (val ? sanitizeText(val, 30) : undefined)),
  serviceName: z
    .string()
    .max(100, "Nome do serviço muito longo.")
    .optional()
    .transform((val) => (val ? sanitizeText(val, 100) : undefined)),
  notes: z
    .string()
    .max(500, "Anotações devem ter no máximo 500 caracteres.")
    .optional()
    .transform((val) => (val ? sanitizeText(val, 500) : undefined)),
});

export type ScheduleUpdateInput = {
  date: string;
  timeSlot: string;
  status: "available" | "booked" | "blocked";
  clientName?: string;
  clientPhone?: string;
  serviceName?: string;
  notes?: string;
};

export const time30MinSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):(00|30)$/, { message: "O horário deve ter minutos :00 ou :30." });

export const adminAppointmentStatusSchema = z.enum(["booked", "blocked"], {
  message: "Status inválido. Deve ser 'booked' ou 'blocked'.",
});

export const createScheduleAdminSchema = z
  .object({
    date: dateStringSchema,
    startTime: time30MinSchema,
    endTime: time30MinSchema,
    status: adminAppointmentStatusSchema,
    clientName: z
      .string()
      .min(1, "Nome da cliente é obrigatório.")
      .max(150, "O nome do cliente deve ter no máximo 150 caracteres.")
      .transform((val) => sanitizeText(val, 150)),
    serviceName: z
      .string()
      .min(1, "Serviço é obrigatório.")
      .max(100, "Nome do serviço muito longo.")
      .transform((val) => sanitizeText(val, 100)),
    clientPhone: z
      .string()
      .max(30, "Telefone inválido.")
      .optional()
      .transform((val) => (val ? sanitizeText(val, 30) : undefined)),
  })
  .refine(
    (data) => {
      const [sh, sm] = data.startTime.split(":").map(Number);
      const [eh, em] = data.endTime.split(":").map(Number);
      const startMins = sh * 60 + sm;
      const endMins = eh * 60 + em;
      return endMins > startMins;
    },
    {
      message: "O horário de término deve ser posterior ao início.",
      path: ["endTime"],
    }
  );

export type CreateScheduleAdminInput = z.infer<typeof createScheduleAdminSchema>;

export const updateScheduleAdminSchema = z.object({
  id: z.string().uuid("ID de agendamento inválido."),
  clientName: z
    .string()
    .min(1, "Nome da cliente é obrigatório.")
    .max(150, "O nome do cliente deve ter no máximo 150 caracteres.")
    .transform((val) => sanitizeText(val, 150)),
  serviceName: z
    .string()
    .min(1, "Serviço é obrigatório.")
    .max(100, "Nome do serviço muito longo.")
    .transform((val) => sanitizeText(val, 100)),
  status: adminAppointmentStatusSchema,
  clientPhone: z
    .string()
    .max(30, "Telefone inválido.")
    .optional()
    .transform((val) => (val ? sanitizeText(val, 30) : undefined)),
});

export type UpdateScheduleAdminInput = z.infer<typeof updateScheduleAdminSchema>;


