# Work Planning Record Decision (WPRD)

**Projeto** — App Estudo Rotativo\
**Versão** — 0.1\
**Data** — 03/12/2026\
**Estado** — Rascunho para revisão

## 1. Definição do MVP

- **Referências** — [BRD 0.16](BRD.md) e [PRD 0.19](PRD.md). O VARD ainda precisa ser elaborado para orientar a interface dos fluxos completos.
- **Escopo** — PWA pública e responsiva com listas, rotação, sessões planejadas e avulsas, histórico com filtros, tutorial e uso offline. Dados de estudo no navegador, sem conta no MVP. Aceite por RF-001 a RF-007 e RF-010.
- **Publicação** — Cloudflare Workers Static Assets, com origem canônica em estudo-rotativo.asher-ren.com.br. Integração Cloudflare–GitHub informada por Asher. A validação do build, DNS e HTTPS integra a entrega de publicação.
- **Hipótese de rotação** — Estudantes conseguem identificar o que estudar em seguida sem consultar sua sequência manual. Em sessão de avaliação, pedir que concluam uma planejada e identifiquem a próxima disciplina sem orientação. Considerar sustentada no cenário se concluírem sem ajuda e se a indicação corresponder à ordem esperada. Registrar obstáculos com dados fictícios.
- **Hipótese de retomada** — Estudantes conseguem reencontrar o tópico e as notas de um estudo anterior. Pedir que localizem uma sessão fictícia por filtros e recuperem o ponto de parada. Considerar sustentada no cenário se encontrarem a sessão e a nota sem ajuda. Sem execução, manter o resultado inconclusivo.
- **Continuidade técnica** — Validar origem estável, IDs persistentes e migrações transacionais. Demonstrar atualização com rascunho, histórico e rotação preservados, inclusive quando a migração falhar.
- **Pós-MVP** — Conta, sincronização, backup e restauração. Android, LAN e demais evoluções seguem o PRD.

## 2. Plano de desenvolvimento

| Incremento | Dependência | Entrega | Verificação e evidência |
| --- | --- | --- | --- |
| W1 — Base PWA, parte de E1 | Stack local do PRD. Usar origem local ou de homologação estável para validar a atualização. | React, TypeScript, Vite, manifesto, cache dos recursos e IndexedDB versionado. RF-007 e RF-010. | Gravar registro fictício, fechar e reabrir offline, atualizar e conferir persistência. Registrar build, teste de migração e resultado de smoke test. |
| W2 — Listas e rotação, conclusão de E1 | W1 e fluxos pertinentes no VARD | Cadastro e reutilização de disciplinas, sugestão de ordem e gestão da rotação. RF-001 e RF-002. | Executar os casos 7/3, categoria única, lista vazia, reordenação, remoção do pendente e retorno ao primeiro item. |
| W3 — Sessões e histórico, E2 | W2 e fluxos pertinentes no VARD | Abertura, retomada, conclusão, correção, consulta e filtros offline. RF-003 a RF-005 e RF-007. | Testar limite de notas, meia-noite, sessão passada, bloqueio entre abas, desempates, filtros e persistência após fechar. |
| W4 — Tutorial e lançamento, E3 | W3, fluxos do VARD e configuração da hospedagem | Tutorial, aviso de privacidade, homologação e publicação. RF-006 e aceite integrado do MVP. | Validar instalação, acessibilidade, atualização offline, ausência de envio de registros de estudo e HTTPS na origem oficial. Registrar inventário e retenção dos logs da configuração efetiva. |

## 3. Fluxo de trabalho e uso de *skills*

| Rotina | Quando | Execução e evidência |
| --- | --- | --- |
| WRT-001 — Preparação | Antes de cada incremento | Codex confere o estado do repositório, requisitos, dependências e critérios de aceite. Registrar decisões e impedimentos na revisão da entrega. |
| WRT-002 — Qualidade e privacidade | Durante cada incremento | Codex executa checagem de tipos, build e testes pertinentes. Usar dados fictícios e inspecionar requisições nas mudanças de armazenamento, cache e publicação. |
| WRT-003 — Encerramento | Ao concluir cada incremento | Conferir o diff e os resultados, remover somente artefatos temporários gerados no trabalho após validar dependências, e registrar verificações e pendências no PR ou na entrega. |
| WRT-004 — Refatoração | Quando um problema de manutenção for identificado | Registrar o motivo e a decisão de executar ou adiar. Verificar os cenários já aceitos antes e depois. |

As rotinas deste documento são reutilizáveis no repositório. Sua primeira execução em W1 serve para conferir se entradas, comandos e evidências são suficientes.

## 4. Revisão e aprovação

- **Consistência** — W1 a W4 cobrem os requisitos do MVP. O Supabase entra no pós-MVP.
- **Pendências** — Elaborar VARD. A ativação do domínio, a configuração do DNS, o primeiro build pela integração Cloudflare–GitHub e o HTTPS ainda precisam ser verificados. Fixar versões, matriz de navegadores e metas de desempenho. Levantar logs e retenção após configurar a hospedagem (PT-006).
- **Aprovação** — Pendente de revisão de Asher.
