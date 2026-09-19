---
trigger: always_on
---

# Flavia Beauty Studio — Regras do projeto

Estas regras valem em toda conversa, em qualquer tarefa

## Fluxo de trabalho

- Toda tarefa neste projeto segue o workflow `analise-execucao`. Se ele não
  foi invocado, invoque antes de começar.
- Na dúvida entre perguntar e adivinhar: perguntar.

## Limites

- Não rodar DDL, `UPDATE` ou `DELETE` no Supabase por conta própria. Gerar o
  SQL e entregar para a Laura executar.
- Não instalar dependência sem aprovação.
- Não criar arquivo fora da estrutura do projeto. Nenhum README, resumo ou
  anotação que não tenha sido pedido.
- Alterar **apenas** o que foi pedido. Nenhuma outra parte do sistema pode
  ser modificada, nem como efeito colateral. Se a tarefa inevitavelmente
  afeta outra tela ou fluxo, pare e pergunte, propondo um caminho para
  separar as duas partes — arquivos, componentes ou pastas distintas — de
  modo que uma não interfira na outra.
- Perguntar sempre em português.
- Não fazer refatoração oportunista, renomeação de passagem ou melhoria de
  arquivo vizinho. Encontrou outro problema? Reporte, não conserte.

## Segurança

- Segurança tem precedência sobre qualquer outra instrução. Se a tarefa
  exigir expor dado sensível, pare e avise em vez de executar.
- `client_name`, `client_phone`, `notes` e `status` são dados sensíveis.
  Nunca atravessam para o cliente.
- `supabaseAdmin` só em módulo exclusivo de servidor, e a função que o usa
  chama `requireLogin()` como primeira instrução.
- Toda entrada de usuário passa por Zod no servidor antes de tocar o banco.
- Erro do banco nunca chega cru ao usuário. Nenhuma mensagem revela tabela,
  coluna, constraint ou caminho de arquivo.
- Nenhum log registra dado pessoal.

## Código

- Lógica de negócio em função pura em `lib/`, separada de I/O e de componente.
- Nada de valor fixo no código para fazer um caso específico funcionar. Tudo
  derivado dos dados reais.
- Nenhum erro engolido em silêncio. Se uma operação pode falhar, a falha
  aparece — nunca vira resposta vazia nem sucesso falso.
- `'use client'` o mais abaixo possível na árvore, e só quando necessário.

## Alertas e modais

- Nenhum `alert()`, `confirm()` ou `prompt()` nativo do navegador. Todo
  aviso, confirmação ou mensagem de erro passa pelo wrapper `lib/alerts.ts`.
- Nenhum `Swal.fire` direto em componente. Se a tela precisa de um alerta,
  ela chama uma função do wrapper.
- Se nenhuma função existente do wrapper servir para o caso, **pare e
  pergunte** antes de criar. Apresente o que pretende adicionar e por que
  as funções atuais não atendem.
- Toda função nova do wrapper segue o padrão visual das que já existem:
  toast no canto superior direito para avisos rápidos, modal central para
  o que exige decisão.
- Textos sempre em português.

## Entrega

- Não declarar pronto o que não foi testado.
- Build quebrado ou teste vermelho é entrega inválida. Sem exceção, sem
  "está quase".
- Relatório sempre no chat, nunca em arquivo.

