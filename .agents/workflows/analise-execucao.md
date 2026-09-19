---
description: Roteiro padrão de trabalho do Flavia Beauty Studio. Use em toda tarefa: feature nova, correção de bug, ajuste visual, mudança de regra ou refatoração. Percorre 8 fases, com aprovação antes do código e portão de build/tsc/test antes da entrega.
---

# Workflow — Análise e Execução

Roteiro padrão de trabalho do Flavia Beauty Studio. Vale para toda tarefa:
feature nova, correção de bug, ajuste visual, mudança de regra ou
refatoração.

Percorra as fases na ordem. Não pule fase. Não junte fases. Anuncie em qual
fase está ao começar e diga que terminou antes de seguir para a próxima.

---

## Caminho rápido

Algumas tarefas não justificam as oito fases. O caminho rápido — Fase 1,
Fase 4, Fase 6 e Fase 8 — vale **apenas** quando todas estas condições são
verdadeiras:

- Um único arquivo é alterado
- Nenhuma regra de negócio muda
- Nada toca o banco, autenticação ou dado de cliente
- Nenhuma dependência nova

Na dúvida, use o caminho completo. E diga na resposta que usou o caminho
rápido e por quê.

---

## FASE 1 — Entender o pedido

Leia o pedido e entenda o que está sendo pedido. Não é preciso reescrever
nem resumir o pedido de volta.

Diga em uma linha qual será o comportamento observável quando a tarefa
estiver pronta.

Se houver ambiguidade — qual caso de borda vale, qual dos dois
comportamentos é o certo, qual padrão seguir, que dado assumir quando não
foi informado — ou se a tarefa admitir mais de uma solução possível,
**pergunte e pare**. Sempre em português.

Ambiguidade resolvida por adivinhação custa mais que uma pergunta. Uma
escolha errada tomada em silêncio só aparece depois de pronta, e aí já
custou o dobro.

**Portão:** o comportamento esperado foi declarado e não restou dúvida.

---

## FASE 2 — Análise

Leia o código que será tocado. Ler de verdade — não supor como funciona,
não inferir pelo nome do arquivo.

Levante e reporte:

1. **Arquivos envolvidos** — quais serão lidos, quais serão alterados
2. **Como funciona hoje** — o fluxo atual, em poucas linhas
3. **O que pode quebrar** — quem mais consome esse código, quem importa
   esse módulo. Se a alteração afeta outra tela, componente ou fluxo além
   do que foi pedido, **pare e pergunte** antes de seguir, propondo um
   caminho para isolar as duas partes (arquivos, componentes ou pastas
   separadas) de modo que uma não interfira na outra.
4. **Fronteira servidor/cliente** — o que roda onde, e se a mudança move
   algum dado através dessa fronteira
5. **Dados sensíveis no caminho** — se `client_name`, `client_phone`,
   `notes` ou `status` passam por aqui
6. **Toca o banco?** — qual tabela, qual operação, precisa de DDL
7. **A regra já existe em outro lugar?** — se a tarefa muda uma regra de
   negócio, encontre todos os pontos onde ela está escrita: código, testes
   e documentação. Mudar num lugar só deixa os outros mentindo.

Nesta fase nada é escrito. Nenhum arquivo criado, nenhuma linha alterada,
nenhuma dependência instalada.

Se durante a análise você descobrir que o pedido parte de uma premissa
errada — por exemplo, "não está salvando" quando na verdade está salvando e
o problema é de leitura — diga isso antes de qualquer outra coisa. Corrigir
o diagnóstico vale mais que corrigir o código.

**Portão:** os sete pontos foram respondidos e nenhum arquivo foi tocado.

---

## FASE 3 — Plano e aprovação

Apresente:

- Passo a passo do que será feito
- Arquivo por arquivo: o que muda em cada um
- Arquivos novos, se houver, com o caminho exato e a justificativa de por
  que não cabe em arquivo existente
- Dependências novas, se houver, com justificativa
- Testes que serão escritos ou adaptados
- SQL que a Laura precisará rodar, se houver
- Riscos e o que fica de fora

Se houver mais de um caminho possível, apresente as opções com o trade-off
de cada uma em vez de escolher sozinho.

**Portão:** a Laura respondeu "pode ir". Sem isso, não avance.

---

## FASE 4 — Implementação

Só aqui o código é escrito.

- Faça apenas o que foi aprovado na Fase 3. Desvio do plano exige voltar
  e avisar.
- Nenhuma outra parte do sistema pode ser alterada. Só os arquivos
  listados no plano são tocados.
- Se no meio da implementação ficar claro que a mudança afeta outra tela
  ou fluxo, pare e volte à Fase 3 com a proposta de isolamento. Não
  altere a outra parte por conta própria.
- Encontrou outro problema pelo caminho? Anote para reportar na Fase 8.
  Não conserte agora.

**Portão:** todos os itens do plano foram implementados, e nada além deles.

---

## FASE 5 — Testes

Escreva teste para o comportamento novo, cobrindo:

- O caminho feliz
- Os casos de borda levantados na Fase 1
- O caso de erro — o que acontece quando a entrada é inválida ou a
  operação falha

Se a tarefa mudou uma regra, adapte os testes existentes que assumiam a
regra antiga. Corrija a expectativa; não apague o teste.

**Portão:** existe teste para cada comportamento acima.

---

## FASE 6 — Portão de entrega

A tarefa não está pronta enquanto os três comandos abaixo não passarem.
Rode nesta ordem e cole a saída real de cada um na resposta:

1. `npm run build`
2. `npx tsc --noEmit`
3. `npm test`

Regras deste portão:

- Sem as três saídas coladas, a tarefa não foi entregue. Dizer que rodou
  não substitui a saída.
- Build quebrado é entrega inválida. Não existe "está quase" nem "só falta
  um detalhe". Conserte antes de responder.
- Teste vermelho é entrega inválida — inclusive teste que já estava
  vermelho antes. Se estava quebrado antes da sua alteração, diga isso e
  conserte ou reporte; não ignore.
- Se algum dos três não pôde ser executado, diga qual, por quê, e não
  declare a tarefa pronta.

O `build` vem primeiro de propósito: ele pega coisas que o `tsc` não vê,
como código de servidor vazando para o bundle do cliente.

**Regra de parada:** se após duas tentativas de correção algum dos três
comandos continuar falhando, pare. Reporte o erro, o que você tentou e o
que suspeita. Não fique iterando. Uma tarefa incompleta e honesta vale mais
que uma entrega que não sobe.

**Portão:** as três saídas estão coladas na resposta e as três passaram.

---

## FASE 7 — Revisão de segurança

Percorra este checklist sobre o que você acabou de escrever. Responda item
a item, nomeando arquivo e linha onde couber:

1. Algum dado sensível (`client_name`, `client_phone`, `notes`, `status`)
   atravessa para o cliente — por props, payload de Server Component,
   resposta de API ou mensagem de erro?
2. `supabaseAdmin` foi usado? Em módulo marcado como exclusivo de servidor?
   A função chama `requireLogin()` como primeira instrução?
3. Alguma Server Action, rota ou operação destrutiva ficou sem verificação
   de sessão?
4. Toda entrada de usuário passa por Zod no servidor antes de tocar o banco?
5. Alguma variável nova ganhou prefixo `NEXT_PUBLIC_`? Ela pode mesmo ser
   lida por qualquer visitante?
6. Erro do banco pode chegar cru ao usuário? Alguma mensagem revela tabela,
   coluna, constraint ou caminho de arquivo?
7. Algum log passou a registrar dado pessoal?
8. A view pública continua expondo apenas `date`, `start_time`, `end_time`?
9. Algum `'use client'` novo foi introduzido? É mesmo necessário, e está o
   mais abaixo possível na árvore?
10. Um módulo de servidor passou a ser importado por um componente cliente?

**Portão:** os dez itens têm resposta limpa. Qualquer item sem resposta
limpa: pare e reporte. Não entregue com ressalva escondida no meio do texto.

---

## FASE 8 — Relatório

Responda no chat — não em arquivo:

- **O que mudou** — arquivo por arquivo, uma linha cada
- **Saída dos três comandos** — build, tsc e test, como saíram no terminal
- **Testes** — quantos foram escritos ou adaptados, e o que cobrem
- **Segurança** — resultado da Fase 7 em uma linha, ou os itens que ficaram
  em aberto
- **Ação manual necessária** — SQL para a Laura rodar, variável de
  ambiente, passo de deploy. Se não houver, diga que não há.
- **O que não foi feito** — o que ficou fora do escopo, e os problemas que
  você encontrou pelo caminho mas não consertou
- **Decisões** — se precisou escolher entre duas formas de fazer, qual
  escolheu e por quê
- **Riscos** — o que merece olho humano antes de ir para produção