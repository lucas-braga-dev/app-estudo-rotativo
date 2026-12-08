# Work Planning Record Decision (WPRD)

**Projeto** — App Estudo Rotativo\
**Versão** — 1.0\
**Data** — 03/12/2026\
**Estado** — Aprovado

## 1. Definição do MVP

- **Referências** — [BRD 0.18](BRD.md), [PRD 0.21](PRD.md) e [VARD 0.7](VARD.md).
- **Escopo** — PWA pública e responsiva com listas, rotação, sessões planejadas e avulsas, histórico com filtros, tutorial e uso offline. Dados de estudo no navegador, sem conta no MVP. Aceite por RF-001 a RF-007 e RF-010.
- **Primeiro acesso** — O tutorial é obrigatório. Confirmar uma lista ativa com ao menos uma disciplina libera o Início com a sugestão, de onde o estudante segue o fluxo normal até consultar a sessão no histórico.
- **Sessões e rotação** — Após o tutorial, a avulsa exige uma lista ativa, que pode estar vazia. Guardar no registro o nome livre digitado, sem cadastrar uma disciplina. Estudar outra disciplina da lista mantém os vínculos de lista e disciplina no histórico e preserva o item pendente. A rotação avança ao concluir a disciplina da vez.
- **Histórico** — Cartões compactos com tópico, faixa de cor e acesso aos detalhes. Na faixa dos registros vinculados, usar 25% para a cor da lista e 75% para a da disciplina. Usar cinza nas avulsas. Atribuir uma cor aleatória à disciplina no cadastro e permitir edição na configuração da lista. Combinar filtros por tópico, disciplina estudada e data de início. Exibir do cadastro mais recente ao mais antigo.
- **Publicação** — Cloudflare Workers Static Assets, com origem canônica em estudo-rotativo.asher-ren.com.br. Integração Cloudflare–GitHub informada por Asher. A validação do build, DNS e HTTPS integra a entrega de publicação.
- **Hipótese de rotação** — Estudantes conseguem identificar o que estudar em seguida sem consultar sua sequência manual. Em sessão de avaliação, pedir que concluam uma planejada e identifiquem a próxima disciplina sem orientação. Considerar sustentada no cenário se concluírem sem ajuda e se a indicação corresponder à ordem esperada. Registrar obstáculos com dados fictícios.
- **Hipótese de retomada** — Estudantes conseguem reencontrar o tópico e as notas de um estudo anterior. Pedir que localizem uma sessão fictícia por filtros e recuperem o ponto de parada. Considerar sustentada no cenário se encontrarem a sessão e a nota sem ajuda. Sem execução, manter o resultado inconclusivo.
- **Continuidade técnica** — Validar origem estável, IDs persistentes e migrações transacionais. Demonstrar atualização com rascunho, histórico e rotação preservados, inclusive quando a migração falhar.
- **Pós-MVP** — Conta, sincronização, backup e restauração. Android, LAN, ordenação selecionável do histórico e demais evoluções seguem o PRD.

## 2. Plano de desenvolvimento

| Incremento | Dependência | Entrega | Verificação e evidência |
| --- | --- | --- | --- |
| W1 — Base PWA, parte de E1 | Stack local do PRD. Usar origem local ou de homologação estável para validar a atualização. | React, TypeScript, Vite, manifesto, cache dos recursos e IndexedDB versionado. RF-007 e RF-010. | Gravar registro fictício, fechar e reabrir offline, atualizar e conferir persistência. Registrar build, teste de migração e resultado de smoke test. |
| W2 — Listas e rotação, conclusão de E1 | W1 | Tutorial obrigatório de configuração da primeira lista, cadastro e reutilização de disciplinas, edição de cores na configuração da lista e sugestão de sequência. RF-001, RF-002 e configuração inicial de RF-006. | Verificar que uma disciplina basta para concluir a configuração inicial e que reabrir preserva esse estado. Cobrir os casos 7/3, categoria única, lista ativa vazia, reordenação, remoção do pendente, retorno ao primeiro item e persistência das cores. |
| W3 — Sessões e histórico, E2 | W2 | Abertura com disciplina sugerida, avulsa com nome livre, retomada, conclusão, correção de intervalo e histórico offline com faixas de cor. RF-003 a RF-005 e RF-007. | Testar estudo fora da vez e avulsa com lista vazia, faixa cinza e faixa de duas cores, recuperação de notas ao reabrir a janela, limite de notas, meia-noite, estudo passado, bloqueio entre abas, filtros, ordem por cadastro e persistência. |
| W4 — Orientação e lançamento, E3 | W3, arte final do logotipo e configuração da hospedagem | Completar a orientação do tutorial sobre iniciar, concluir e consultar uma sessão. Publicar aviso de privacidade, aplicar logotipo e homologar a PWA. RF-006 e aceite integrado do MVP. | Percorrer de uma instalação nova até encontrar as notas da primeira sessão no histórico. Validar instalação, acessibilidade, atualização offline, ausência de envio de registros de estudo e HTTPS na origem oficial. Registrar inventário e retenção de logs. |

### Primeira entrega detalhada — W1

1. Inicializar React, TypeScript e Vite com dependências fixadas e comandos de desenvolvimento, checagem de tipos e compilação. Usar uma origem local estável para as verificações.
2. Criar o manifesto de instalação e o service worker com Workbox. Usar um ícone provisório até concluir o logotipo definido no VARD. Pré-carregar os recursos da interface para reabertura offline após a primeira visita com conexão.
3. Preparar IndexedDB com Dexie, identificadores estáveis e esquema versionado. Usar registros fictícios para exercitar abertura, gravação e migração. Manter a base anterior legível em caso de falha de migração.
4. Compilar duas versões e validar no navegador, na mesma origem, a reabertura offline e a atualização com dados preservados. Registrar versão, navegador, cenário e resultado. A instalação e a atualização em aparelhos reais entram na homologação de W4.

### Aceite e publicação

- Executar Vitest para regras de domínio e armazenamento conforme o incremento e Playwright para os fluxos integrados em Chromium, Firefox e WebKit. Registrar a matriz e as versões usadas na homologação.
- Conferir os cenários do VARD em tela estreita, tela ampla e texto ampliado. Verificar foco, nomes acessíveis dos ícones, navegação por teclado e leitura das janelas de sessão e histórico.
- Homologar com dados fictícios. Verificar RF-001 a RF-007 e RF-010 antes de publicar. Registrar a configuração de DNS e HTTPS, a compilação no Cloudflare e os resultados na origem canônica.

### Homologação de W4 em 06/12/2026

| Cenário | Evidência ou condição para concluir |
| --- | --- |
| Fluxos automatizados | Windows, Node.js 24.11.1 e Playwright 1.65.2 com Chromium 159.0.8154.6, Firefox 159.0 e WebKit 27.2. Cobertura do primeiro acesso até as notas no histórico, incluindo ativação por teclado, texto a 200% em tela de 390 px e reabertura da janela de conclusão após Esc. A atualização entre dois builds locais verifica a preservação de dados e o cenário monitora requisições para origens externas. |
| Instalação e reabertura offline no Windows | A versão publicada na origem oficial foi instalada no Chrome 158.0.8127.108 com perfil temporário. Abriu em modo independente e reabriu com a rede desabilitada no navegador. A instalação de teste foi removida. |
| Instalação e atualização em Android e iOS | Pendentes em aparelhos reais. Registrar modelo, sistema e navegador. Instalar a partir da origem oficial, criar uma sessão concluída e deixar um rascunho aberto. Reabrir pelo ícone em modo avião. Após uma atualização na mesma origem, conferir lista, rotação, rascunho e histórico. |
| Leitor de tela | Pendente com tecnologia assistiva. Percorrer a configuração inicial, a primeira sessão e a consulta do histórico. Registrar anúncio dos campos, erros, estado da sessão, títulos dos diálogos e retorno de foco. |
| Hipóteses de rotação e retomada | Inconclusivas até a avaliação com estudantes. Usar uma lista fictícia com duas disciplinas. Pedir que concluam a primeira sessão, indiquem o que estudar em seguida e recuperem as notas pelo filtro de tópico. Anotar conclusão sem ajuda e obstáculos observados. |
| Publicação e logs | DNS e HTTPS verificados. A origem oficial serviu o manifesto e o service worker via Cloudflare. A confirmação do build vinculado ao commit e o inventário de categorias, destinos e prazos de descarte dos logs dependem do painel do projeto. |

As instruções de instalação da Ajuda seguem a documentação do [Chrome para Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=pt-BR), do [Safari no iPhone](https://support.apple.com/guide/iphone/iphea86e5236/ios), do [Chrome para computador](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DDesktop&hl=pt-BR) e do [Microsoft Edge](https://support.microsoft.com/pt-br/edge/install-manage-or-uninstall-apps-in-microsoft-edge).

## 3. Fluxo de trabalho e uso de *skills*

| Rotina | Quando | Execução e evidência |
| --- | --- | --- |
| WRT-001 — Preparação | Antes de cada incremento | Codex confere o estado do repositório, requisitos, dependências e critérios de aceite. Registrar decisões e impedimentos na revisão da entrega. |
| WRT-002 — Qualidade e privacidade | Durante cada incremento | Codex executa checagem de tipos, build e testes pertinentes. Usar dados fictícios e inspecionar requisições nas mudanças de armazenamento, cache e publicação. |
| WRT-003 — Encerramento | Ao concluir cada incremento | Conferir o diff e os resultados, remover somente artefatos temporários gerados no trabalho após validar dependências, e registrar verificações e pendências no PR ou na entrega. |
| WRT-004 — Refatoração | Quando um problema de manutenção for identificado | Registrar o motivo e a decisão de executar ou adiar. Verificar os cenários já aceitos antes e depois. |

As rotinas deste documento são reutilizáveis no repositório. Sua primeira execução em W1 serve para conferir se entradas, comandos e evidências são suficientes.

### Integração contínua e publicação

| Incremento | Entrega | Critério de aceite |
| --- | --- | --- |
| CI | Instalar pelo lockfile com Node 24. Rodar tipos, Vitest, build e Playwright nos três navegadores, incluindo atualização offline e preservação dos dados. Aplicar migrações e executar os testes SQL transacionais com `psql` em Supabase isolado. Guardar traces e screenshots de falhas por prazo curto. | O check obrigatório `Validação` só passa quando todos os jobs exigidos pelo evento passam. |
| Segurança | Auditar dependências diretas e transitivas, incluindo as de desenvolvimento, com bloqueio a partir de vulnerabilidades altas. Revisar dependências novas em PRs, configurar Dependabot para npm e Actions e reavaliar o lockfile periodicamente. Adotar análise estática, varredura de segredos e push protection. Fixar Actions por SHA e limitar permissões e credenciais por job. | PRs com achados bloqueantes ficam impedidos de integrar e commits reprovados ficam impedidos de publicar. |
| Publicação | Exigir `Validação` na branch de produção e repetir os checks após o merge. Retirar a promoção automática pelo Workers Builds e publicar pelo GitHub Actions o mesmo artefato validado, com credenciais do ambiente de produção e deploys serializados. | Induzir uma falha num check obrigatório e confirmar que a versão ativa do Worker permanece a mesma. |
| Pós-publicação | Verificar HTTPS, página inicial, manifesto e service worker na origem oficial. Registrar o commit e a versão do Worker e verificar o procedimento de rollback. | Uma publicação é rastreável e a equipe consegue identificar e restaurar a versão anterior. |
| Qualidade complementar | Automatizar verificações de acessibilidade nos fluxos de onboarding e sessão. Medir o JavaScript inicial antes de definir um orçamento obrigatório. | As medições estabelecem a linha de base para tornar os limites obrigatórios. |

A homologação da publicação depende da configuração efetiva do GitHub e do Worker da Cloudflare. A validação de migrações usa um banco isolado e a publicação da PWA não aplica migrações ao Supabase remoto.

#### Ativação do deploy

1. Concluir a execução do CI no GitHub. Proteger `main` com PR obrigatório e exigir o check `Validação` emitido pelo GitHub Actions. Habilitar push protection e os alertas do Dependabot nas configurações de segurança.
2. No ambiente GitHub `production`, restringir a branch a `main` e cadastrar `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_WORKER_NAME` como variáveis, usando o Worker existente que serve o domínio oficial. Cadastrar `CLOUDFLARE_API_TOKEN` como segredo do ambiente, com acesso de edição de Workers limitado à conta de produção.
3. Na Cloudflare, registrar a versão ativa e desativar a promoção automática pelo Workers Builds antes de habilitar a publicação no GitHub. Conferir que o domínio oficial está associado ao Worker existente. Manter `PUBLICACAO_AUTOMATICA` ausente até concluir essas verificações. [Configuração do Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
4. Definir a variável de **repositório** `PUBLICACAO_AUTOMATICA=true` e validar a primeira publicação num push aprovado em `main`. Conferir o commit e o identificador da versão no resumo da execução, além da comparação da página, do manifesto e do service worker com o artefato publicado. O build de produção mantém conta e sincronização desativadas enquanto PT-002 estiver aberta no [PRD](PRD.md).
5. Homologar uma falha de validação em ambiente isolado e comparar a versão ativa antes e depois. Se uma publicação precisar ser revertida, desabilitar `PUBLICACAO_AUTOMATICA`, verificar se há uma execução de publicação em andamento e, no histórico de Deployments do Worker, restaurar a versão íntegra registrada anteriormente. Repetir a verificação na origem oficial. [Rollback de Workers](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

## 4. Revisão e aprovação

- **Consistência** — W1 a W4 cobrem os requisitos do MVP. O Supabase entra no pós-MVP.
- **Integração contínua** — Asher aprovou a inclusão dos workflows no plano em 08/12/2026. A proteção da branch e o bloqueio do deploy dependem de homologação.
- **Decisões consolidadas** — A configuração inicial exige uma lista com pelo menos uma disciplina. As avulsas exigem lista ativa após o tutorial, inclusive se estiver vazia. O nome livre permanece no registro, e estudar fora da vez dentro da lista preserva a disciplina pendente.
- **Pendências de homologação** — A matriz de W4 registra as verificações realizadas e as pendentes. O acompanhamento do build na integração Cloudflare–GitHub, do desempenho e dos logs da hospedagem permanece em PT-006 no [PRD](PRD.md).
- **Aprovação** — Asher aprovou os quatro documentos após a revisão final e confirmou os vínculos de lista e disciplina no estudo antecipado. Em 06/12/2026, aprovou o MVP e confirmou [Estudo Rotativo.png](../public/Estudo%20Rotativo.png) como logotipo único.
