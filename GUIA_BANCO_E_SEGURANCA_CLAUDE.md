# 📋 Briefing Técnico & Roteiro de Instrução: Banco de Dados & Segurança
### Projeto: Flavia Beauty Studio (Next.js 16 + React 19 + TypeScript)

> **Instrução para o Claude:**  
> Você atuará como o mentor técnico do desenvolvedor neste módulo. O objetivo é guiá-lo **passo a passo, de forma didática e manual**, para configurar o **banco de dados** e a **camada de segurança máxima** do projeto, sem que você faça o código no lugar dele sem explicação.  
> O desenvolvedor quer aprender executando cada etapa.  
> Quando você concluir a camada de banco de dados e segurança (validação da conexão e queries seguras), **a parte de desenvolvimento visual/frontend e integração das telas será feita pelo outro assistente (Antigravity)**.

---

## 1. Contexto do Projeto Atual

- **Framework:** Next.js 16.3.3 (App Router)
- **Biblioteca de UI:** React 19.2.8
- **Linguagem:** TypeScript 5
- **Estilização:** Tailwind CSS v4
- **Autenticação existente:**
  - Localizada em `lib/auth.ts`.
  - Baseada em cookies seguros HTTP-Only (`fv_session`) com assinatura HMAC-SHA256 (`SESSION_SECRET`) e proteção contra timing attacks com `crypto.timingSafeEqual`.
  - Controle de acesso via `requireLogin()` e `isLoggedIn()`.
- **Credenciais do Admin:** Armazenadas no arquivo `.env.local` (`ADMIN_USER`, `ADMIN_PASSWORD`, `SESSION_SECRET`).

---

## 2. Objetivo Desta Etapa

Criar e configurar um **banco de dados relacional seguro (PostgreSQL via Supabase)** para gerenciar a agenda do estúdio, garantindo:
1. **Zero vazamento de dados sensíveis:** O público no site só pode consultar datas e horários que estão disponíveis (`status = 'available'`). Nomes de clientes, telefones ou anotações internas da Flávia **nunca** devem ser acessíveis publicamente.
2. **Proteção contra ataques:** Prevenção total contra SQL Injection (via ORM/Query Builder parametrizado), proteção de variáveis de ambiente, sanitização de inputs com validação estrita (Zod) e políticas RLS (Row Level Security).
3. **Persistência confiável:** Capacidade de rodar localmente e em produção (Vercel/servidor em nuvem) sem problemas de sistema de arquivos efêmero.

---

## 3. Passo a Passo que o Claude Deve Conduzir com o Usuário

Guie o usuário sequencialmente pelas etapas abaixo, confirmando a conclusão de cada uma antes de avançar:

---

### ETAPA 1: Provedor de Banco de Dados (Supabase PostgreSQL)
- **O que orientar:**
  1. Ajudar o usuário a criar um projeto gratuito no [Supabase](https://supabase.com).
  2. Ensinar onde localizar a URL do projeto (`NEXT_PUBLIC_SUPABASE_URL`), a chave anônima pública (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) e a chave secreta de serviço (`SUPABASE_SERVICE_ROLE_KEY`).
  3. Explicar a diferença crucial de segurança entre a chave *Anon* (para leituras públicas autorizadas via RLS) e a *Service Role* (que nunca pode ir para o cliente/browser, ficando restrita aos Server Actions autenticados).

---

### ETAPA 2: Modelagem do Schema do Banco (SQL)
- **O que orientar:**
  Instruir o usuário a rodar o script SQL no SQL Editor do Supabase para criar a tabela `schedules` (ou `appointments`).

  **Estrutura da Tabela Sugerida:**
  ```sql
  -- Tabela de Horários e Agendamentos
  CREATE TABLE public.schedules (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      date DATE NOT NULL,                         -- Ex: '2026-09-20'
      time_slot VARCHAR(10) NOT NULL,             -- Ex: '07:00', '08:30', '10:00'
      status VARCHAR(20) NOT NULL DEFAULT 'available', -- 'available', 'booked', 'blocked'
      client_name VARCHAR(150),                   -- Nome da cliente (SENSÍVEL)
      client_phone VARCHAR(30),                   -- Telefone/WhatsApp (SENSÍVEL)
      service_name VARCHAR(100),                  -- Serviço escolhido (Ex: 'Volume Russo')
      notes TEXT,                                 -- Anotações internas da Flávia (SENSÍVEL)
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      CONSTRAINT unique_date_time UNIQUE (date, time_slot)
  );

  -- Índices para performance em buscas por data e status
  CREATE INDEX idx_schedules_date ON public.schedules(date);
  CREATE INDEX idx_schedules_status ON public.schedules(status);
  ```

---

### ETAPA 3: Políticas de Segurança em Nível de Linha (RLS - Row Level Security)
- **O que orientar:**
  Explicar e aplicar as regras de segurança no banco de dados para que ninguém de fora consiga burlar a API:
  1. Habilitar RLS:
     ```sql
     ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
     ```
  2. **Regra Pública (Leitura restrita):** Qualquer visitante anônimo só pode ler os campos não sensíveis de registros com status `'available'`:
     ```sql
     -- Criação de uma View Pública Segura para evitar expor colunas sensíveis
     CREATE OR REPLACE VIEW public.available_slots AS
     SELECT id, date, time_slot, status
     FROM public.schedules
     WHERE status = 'available';

     -- Permitir leitura pública apenas na view ou com política estrita
     CREATE POLICY "Permitir leitura pública apenas de horários livres"
     ON public.schedules
     FOR SELECT
     TO anon, authenticated
     USING (status = 'available');
     ```
  3. **Regra Administrativa:** Somente o backend autenticado com `SUPABASE_SERVICE_ROLE_KEY` (usado nas Server Actions protegidas por `requireLogin()`) tem permissão total para inserir, atualizar ou ler dados de clientes (`booked`/`blocked`).

---

### ETAPA 4: Configuração de Variáveis de Ambiente
- **O que orientar:**
  Instruir o usuário a adicionar as novas variáveis no `.env.local`:
  ```env
  NEXT_PUBLIC_SUPABASE_URL="https://seu-projeto.supabase.co"
  NEXT_PUBLIC_SUPABASE_ANON_KEY="sua-chave-anon"
  SUPABASE_SERVICE_ROLE_KEY="sua-chave-secreta-service-role"
  ```
  *Lembrar o usuário de verificar se o arquivo `.env.local` está no `.gitignore` para evitar commits acidentais de credenciais.*

---

### ETAPA 5: Instalação de Dependências
- **O que orientar:**
  Instruir o usuário a rodar no terminal do projeto:
  ```bash
  npm install @supabase/supabase-js zod
  ```
  - `@supabase/supabase-js`: Cliente oficial de conexão com o banco.
  - `zod`: Validação e sanitização estrita de dados antes de qualquer query no banco.

---

### ETAPA 6: Criação dos Clientes de Banco em `lib/`
- **O que orientar:**
  Explicar e orientar a criação de dois arquivos em `lib/`:
  1. `lib/supabaseClient.ts`: Cliente para operações públicas seguras (usando a chave Anon).
  2. `lib/supabaseAdmin.ts`: Cliente administrativo exclusivo do servidor (usando `SUPABASE_SERVICE_ROLE_KEY`), que valida se o código está sendo executado no servidor e nunca expõe a chave ao browser.

---

### ETAPA 7: Schemas de Validação e Sanitização (Zod) em `lib/validations.ts`
- **O que orientar:**
  Criar schemas para impedir injeção e dados inválidos:
  - Validar formato de datas (`YYYY-MM-DD`).
  - Validar slots de horário autorizados (ex: horários válidos do studio: 07:00, 08:30, 10:00, 11:30).
  - Sanitizar textos (nomes de clientes, anotações) removendo tags HTML/scripts suspeitos.

---

### ETAPA 8: Funções Seguras de Consulta (Data Access Layer) em `lib/db-schedule.ts`
- **O que orientar:**
  Criar as funções base separadas por privilégio:
  1. `getAvailableSlots(startDate, endDate)`:
     - Função **pública**.
     - Retorna estritamente `{ id, date, time_slot }`.
     - Nunca retorna campos como `client_name`, `client_phone` ou `notes`.
  2. `getAllAdminSchedules(date)`:
     - Função **privada / protegida**.
     - Chama obrigatoriamente `requireLogin()` do `lib/auth.ts` antes de consultar.
     - Retorna todos os dados para visualização da Flávia no painel.
  3. `updateSlotStatus(id, status, clientData)`:
     - Função **privada / protegida**.
     - Chama `requireLogin()`, valida os dados com Zod e atualiza via `supabaseAdmin`.

---

### ETAPA 9: Teste de Conexão e Validação da Segurança
- **O que orientar:**
  1. Criar um script temporário de teste ou Server Action de teste para verificar se o banco conecta com sucesso.
  2. Simular uma requisição anônima para comprovar que tentar ler dados de clientes resulta em erro ou dados omitidos.
  3. Garantir que o projeto compila sem erros de TypeScript (`npm run build` ou `npx tsc --noEmit`).

---

## 4. Ponto de Parada (Finalização do Módulo)

Assim que o usuário concluir a **ETAPA 9** e o banco estiver:
1. Conectado e funcional,
2. Com schema e tabelas criados,
3. Com RLS ativado e políticas de proteção de dados sensíveis ativas,
4. Com as funções de leitura/escrita prontas em `lib/`,

O Claude deve instruir o usuário a:
> *"Pronto! A infraestrutura do banco de dados e a camada de segurança estão 100% configuradas e blindadas. Agora volte ao outro assistente (Antigravity) para ele inspecionar os arquivos, validar a integração e construir as interfaces visuais do calendário público e do painel admin."*
