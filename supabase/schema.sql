-- ==============================================================================
-- SCHEMA DO BANCO DE DADOS: Flavia Beauty Studio
-- Sistema de Agendamentos e Horários com Segurança Máxima (RLS)
-- ==============================================================================

-- 1. Criação da tabela de horários
CREATE TABLE IF NOT EXISTS public.schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL,                         -- Exemplo: '2026-09-25'
    time_slot VARCHAR(10) NOT NULL,             -- Exemplo: '07:00', '08:30', '10:00', '11:30'
    status VARCHAR(20) NOT NULL DEFAULT 'available', -- 'available' (livre), 'booked' (ocupado), 'blocked' (bloqueado)
    client_name VARCHAR(150),                   -- DADO SENSÍVEL: Nome da cliente
    client_phone VARCHAR(30),                   -- DADO SENSÍVEL: Telefone / WhatsApp
    service_name VARCHAR(100),                  -- Serviço escolhido (Ex: 'Extensão de Cílios Fox')
    notes TEXT,                                 -- DADO SENSÍVEL: Anotações da Flávia
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_date_time_slot UNIQUE (date, time_slot),
    CONSTRAINT valid_status CHECK (status IN ('available', 'booked', 'blocked'))
);

-- 2. Índices para consultas ultra-rápidas
CREATE INDEX IF NOT EXISTS idx_schedules_date ON public.schedules(date);
CREATE INDEX IF NOT EXISTS idx_schedules_status ON public.schedules(status);
CREATE INDEX IF NOT EXISTS idx_schedules_date_status ON public.schedules(date, status);

-- 3. Habilitação obrigatória de RLS (Row Level Security)
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;

-- 4. POLÍTICAS DE SEGURANÇA (RLS):

-- Política A: PÚBLICA (Qualquer visitante anônimo ou usuário do site)
-- Regra de Ouro: Visitantes anônimos SÓ PODEM ler registros cujo status seja 'available'.
-- Registros 'booked' ou 'blocked' são completamente invisíveis para usuários anônimos.
DROP POLICY IF EXISTS "Visitantes podem ver apenas slots disponíveis" ON public.schedules;
CREATE POLICY "Visitantes podem ver apenas slots disponíveis"
ON public.schedules
FOR SELECT
TO anon, authenticated
USING (status = 'available');

-- 5. VIEW PÚBLICA SEGURA (a única janela do site público para o banco):
--
-- Por que esta view NÃO filtra por status:
-- A página pública monta a grade completa do prédio (07:00 às 22:00) e RISCA os horários
-- que a Flávia já ocupou sob a regra S <= T <= E. Para riscar, ela precisa justamente enxergar as linhas
-- 'booked' e 'blocked'. Uma view que só mostrasse as linhas 'available' faria o site
-- exibir horários já ocupados como se estivessem livres — duas clientes marcariam no
-- mesmo horário.
--
-- A blindagem aqui NÃO é esconder linhas, e sim esconder COLUNAS: client_name,
-- client_phone e notes simplesmente não existem nesta view. Mesmo um SELECT * feito
-- por um atacante retorna apenas id, date, time_slot e status.
DROP VIEW IF EXISTS public.public_available_schedules;

CREATE OR REPLACE VIEW public.public_schedule AS
SELECT
    id,
    date,
    time_slot,
    status
FROM public.schedules;

-- security_invoker = off (padrão do Postgres, explicitado aqui de propósito):
-- a view roda com os privilégios do dono, então ela enxerga todas as linhas da tabela
-- base apesar do RLS. É isso que permite ao público saber quais horários estão ocupados,
-- sem nunca ter acesso às colunas sensíveis.
ALTER VIEW public.public_schedule SET (security_invoker = off);

GRANT SELECT ON public.public_schedule TO anon, authenticated;

-- Trancamos a tabela base para o público: o anon perde qualquer acesso direto a
-- public.schedules e passa a enxergar o banco EXCLUSIVAMENTE pela view acima.
-- Assim, vazar PII pela chave pública deixa de depender de escrever a query certa —
-- passa a ser impossível, porque as colunas sensíveis não estão ao alcance do anon.
REVOKE ALL ON public.schedules FROM anon;

COMMENT ON VIEW public.public_schedule IS
    'Única janela pública para a agenda. Expõe todas as linhas, mas apenas colunas não sensíveis.';

-- 6. Comentários para documentação no Supabase
COMMENT ON TABLE public.schedules IS 'Tabela de agenda e horários com proteção RLS de dados sensíveis.';
COMMENT ON COLUMN public.schedules.client_name IS 'Nome da cliente - visível apenas no painel administrativo.';
COMMENT ON COLUMN public.schedules.client_phone IS 'Telefone da cliente - visível apenas no painel administrativo.';
