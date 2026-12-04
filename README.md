# 🚀 Service Business Platform - Modular SaaS

Plataforma web modular desenvolvida em **Next.js (App Router)** e **TypeScript**, projetada para atender microempreendedores e profissionais autônomos na digitalização de seus negócios, catálogo de serviços e automação de agendamentos.

A arquitetura foi estruturada no modelo *white-label*, permitindo fácil personalização de identidade visual, serviços ofertados, regras de atendimento e canais de contato conforme o segmento do empreendedor.

---

### 💼 Recursos Principais

* **Portal Público (Conversão & Atendimento):**
  * Vitrine digital personalizável para apresentação de serviços, pacotes, promoções e localização.
  * Fluxo de agendamento online com cálculo automatizado de intervalos e validação de disponibilidade em tempo real.
  * Canal direto para captação de leads, dúvidas e feedbacks de clientes.
* **Painel Administrativo (Gestão Operacional):**
  * Acesso restrito e autenticação segura via Supabase Auth.
  * Gestão de grade de horários, bloqueios de agenda e controle de atendimentos.
  * Automação de processamento de agenda e suporte operacional integrado via Inteligência Artificial (Google Gemini API).
* **Confiabilidade & Qualidade:**
  * Suíte de testes automatizados (unitários e de integração) cobrindo regras de agendamento, autenticação, intervalo de horários e persistência no banco.

---

### 🛠️ Tecnologias Utilizadas

* **Frontend & Framework:** Next.js (App Router) | React | TypeScript | Tailwind CSS
* **Backend:** Next.js Server Actions | Node.js
* **Banco de Dados & Autenticação:** Supabase (PostgreSQL & Supabase Auth)
* **Inteligência Artificial:** Google Gemini API
* **Testes & Tipagem:** Vitest / Jest | TypeScript Strict Mode

---

### 🏛️ Estrutura do Projeto

* `app/(site)`: Interface pública adaptável ao cliente final (apresentação de serviços, tabela de preços e fluxo de agendamento).
* `app/admin`: Módulo de gestão administrativa e controle de agenda.
* `lib/`: Lógica central de negócio, validações de data/horário, integrações de APIs e suíte de testes.
* `supabase/`: Modelagem relacional, tabelas e políticas de segurança por linha (RLS).

---


