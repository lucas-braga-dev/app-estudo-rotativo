# Product Record Decision (PRD)

**Projeto:** App Estudo Rotativo\
**Versão:** 0.22\
**Estado:** Primeiro incremento de E5 aprovado\
**Data:** 06/12/2026\
**BRD de referência:** [BRD 0.19 aprovado](BRD.md)\
**Fontes:** BRD aprovado e decisões sobre plataforma e autonomia técnica registradas na conversa do projeto.

## 1. O que o sistema deve fazer

### Escopo da primeira versão

A primeira versão será uma PWA pública, responsiva e instalável, distribuída por um site hospedado em HTTPS. O estudante organiza disciplinas em listas reutilizáveis, retoma a próxima sessão de cada lista, registra sessões vinculadas e avulsas com um único intervalo e consulta o histórico geral. O registro funciona offline com os dados disponíveis no aparelho. Conta, sincronização, backup e restauração remotos entram no pós-MVP, conforme a revisão de escopo registrada no BRD.

A versão Android para a Play Store e a implantação residencial na LAN ficam para evoluções futuras. Ficam para evolução também o filtro pela disciplina planejada, a visão única dos tópicos por disciplina, a sugestão de tipo pela data efetiva, múltiplos intervalos, gráficos, métricas por tópico e anexos. Usos específicos para pesquisadores e exclusão ou substituição de sessões inválidas seguem em avaliação futura. Corrigir o intervalo de uma sessão aberta e corrigir horários de uma sessão concluída fazem parte da primeira versão.

### Requisitos funcionais

#### RF-001 — Listas e disciplinas

- **Fase** — MVP.
- **Origem** — FL-003, RN-007, RN-008, RN-017.
- **Regras** — Cadastrar disciplinas como Humanas ou Exatas. Propor uma ordem circular que distribua as categorias, preservando a ordem de cadastro dentro de cada uma. Permitir revisar, reordenar, confirmar, criar e selecionar listas. Uma disciplina compartilhada mantém a mesma identidade e tópicos em listas distintas.
- **Aceite** — Com 7 Humanas e 3 Exatas, verificar trechos circulares de Humanas de 2, 2 e 3. Cobrir lista vazia, categoria única e apenas um item da categoria minoritária.
- **Cores** — Manter a cor de cada lista e atribuir automaticamente uma cor aleatória à disciplina no cadastro. Permitir alterar a cor da disciplina na configuração da lista e manter o valor associado à disciplina compartilhada.

#### RF-002 — Rotação

- **Fase** — MVP.
- **Origem** — FL-003, RN-003, RN-004, RN-007, RN-012.
- **Regras** — Mostrar a próxima disciplina da lista ativa. Concluir a disciplina pendente avança, inclusive em um registro de estudo passado. Concluir outra disciplina da lista registra a sessão na lista e preserva o item pendente. Trocar ou reordenar lista mantém o item pendente, com opção de reiniciar pelo primeiro. Ao remover o pendente, usar o primeiro sobrevivente na sequência anterior circular. Uma lista ativa vazia permite avulsa após o tutorial.
- **Aceite** — Com Redes, Português e Matemática, concluir Redes indica Português. Concluir Matemática fora da vez ou uma avulsa mantém Português. Concluir Português e então Matemática volta a indicar Redes.

#### RF-003 — Abertura e retomada

- **Fase** — MVP.
- **Origem** — FL-001, FL-003, RN-001, RN-004, RN-006, RN-014, RN-016, RN-017.
- **Regras** — Exigir tutorial concluído e lista ativa para iniciar. Preencher a disciplina pendente quando houver e permitir escolher outra disciplina da lista. Exigir tópico e deixar o tipo inicialmente opcional. Para disciplinas cadastradas, permitir reutilizar títulos da mesma disciplina. Escolher Avulsa ou digitar um nome fora da lista ativa cria uma avulsa. Persistir o nome livre na sessão sem criar um cadastro ou vínculo disciplinar. Reabrir o app recupera o rascunho. Enquanto houver sessão aberta, impedir nova abertura, troca de lista e alterações nas listas.
- **Aceite** — Se a última sessão concluída cadastrada de Matemática foi prática em outra lista, inclusive fora da vez, sugerir teoria e permitir troca.

#### RF-004 — Conclusão e correção

- **Fase** — MVP.
- **Origem** — FL-001, FL-004, RN-001, RN-005, RN-006, RN-013, RN-015.
- **Regras** — Capturar data e hora completas na abertura e no encerramento. Exigir exatamente um tipo para concluir e aceitar notas opcionais de até 500 caracteres em texto simples. Permitir sessão curta. Calcular duração pelo intervalo e recalcular após correção.
- **Aceite** — Verificar sessão que cruza a meia-noite, registro passado pelo fluxo normal e término anterior ao início, com confirmação e preenchimento de datas coerentes. Após reabrir dois dias depois para encerrar um estudo de cinco minutos, permitir registrar apenas esses cinco minutos.

#### RF-005 — Histórico

- **Fase** — MVP.
- **Origem** — FL-002, RN-002, RN-011.
- **Regras** — Na tela inicial, abaixo da próxima sessão, mostrar concluídas de todas as listas e avulsas. Exibir tópico e faixa de cores da lista e disciplina, ou faixa cinza nas avulsas. No detalhe, mostrar disciplina ou nome livre quando houver, tipo, notas, datas, horários e duração. Combinar filtros por tópico, disciplina estudada e data específica de início. Mostrar do cadastro mais recente ao mais antigo. A ordenação selecionável por data de início ou duração fica para evolução, com desempate pela ordem de cadastro. O filtro de tópico busca um trecho e ignora diferenças de maiúsculas e acentos.
- **Aceite** — Uma sessão iniciada às 23h50 e encerrada às 00h20 aparece apenas ao filtrar pelo dia em que começou. Verificar a consulta de uma sessão teórica de Redes de Internet sobre Modelo OSI com notas e duração de 30 minutos. No pós-MVP, confirmar que a ordem padrão e a sugestão de tipo usam o instante de cadastro do aparelho mesmo se as sessões sincronizarem em ordem inversa, com desempate estável pelo ID. Por exemplo, buscar LOGICA encontra Introdução à lógica.

#### RF-006 — Tutorial

- **Fase** — MVP.
- **Origem** — FL-003, orientação.
- **Regras** — Exigir o tutorial no primeiro acesso. Concluir a configuração apenas com uma lista ativa de ao menos uma disciplina e então abrir o Início com a sugestão de estudo. Orientar o estudante a iniciar e concluir a sessão pelo fluxo normal e consultá-la no histórico. Persistir a conclusão da configuração inicial no aparelho.
- **Aceite** — Em uma instalação nova, verificar que o app pede o tutorial e dá acesso ao Início após a confirmação de uma lista com uma única disciplina. Seguir a sugestão, concluir a sessão e recuperar as notas pelo histórico. Reabrir e verificar acesso direto ao Início.

#### RF-007 — Uso offline

- **Fase** — MVP.
- **Origem** — FL-005, RQ-001.
- **Regras** — Consultar listas, histórico e notas locais e iniciar, concluir e corrigir sessões sem conexão.
- **Aceite** — Em modo avião, consultar listas, histórico e notas locais, abrir uma planejada, concluir com notas, corrigir horários e reler o registro. Forçar fechamento com sessão aberta e confirmar recuperação. Após o tutorial, remover todas as disciplinas da lista ativa e repetir o fluxo com uma avulsa.

#### RF-008 — Sincronização

- **Fase** — pós-MVP.
- **Origem** — FL-005, RQ-002, conflito de sincronização.
- **Regras** — Confirmar que o uso local segue disponível sem conta e que sincronizar requer conta.
- **Vínculo e lista ativa** — Explicar quais dados serão enviados e que os registros serão preservados. Pedir confirmação antes do primeiro envio. Se a conta estiver sem listas, preservar os nomes e a seleção do aparelho. Caso contrário, importar as listas do aparelho com ` - local`, acrescentando ` 2`, ` 3` e os próximos números quando necessário, e adotar a seleção da conta. Preservar os vínculos de listas, disciplinas e sessões, inclusive entre disciplinas de mesmo nome. Aparelhos vinculados adotam a seleção da conta ao sincronizar. Offline, usam a última seleção conhecida. Se houver sessão aberta, aplicar a troca ao encerrá-la.
- **Aceite** — Vincular a conta e verificar a sincronização inicial. Para alteração posterior, simular a virada do intervalo semanal, manter o aparelho offline e verificar a chegada da sessão ao segundo aparelho na primeira oportunidade autenticada após reconexão. Editar a mesma sessão offline nos dois aparelhos, reunir as versões e verificar que o estudante consegue escolher uma versão ou corrigir o registro. Concluir duas sessões independentes offline para a mesma vez da lista e verificar ambos os registros com um único avanço. Repetir o envio após perda da resposta e verificar que o registro e a rotação permanecem consistentes.
- **Aceite do vínculo** — Com três listas na conta e duas no celular sem conta, cancelar o aviso e verificar que os dados permanecem locais. Confirmar o vínculo e verificar cinco listas, os dois sufixos, a lista ativa da conta e os vínculos das sessões e notas. Repetir com conta sem listas, nomes em colisão, falha de envio seguida de nova tentativa e sessão aberta durante uma troca de seleção.

#### RF-009 — Backup e restauração

- **Fase** — pós-MVP.
- **Origem** — FL-005, RQ-002, RQ-003, restauração.
- **Regras** — Exigir autenticação para fazer backup e para restaurá-lo.
- **Aceite** — Verificar que uma sincronização que altere dados no servidor gera uma cópia automática com essas alterações e que ela permanece recuperável após fechar o app. Verificar que uma sincronização sem alteração remota e o reenvio da mesma operação não geram cópias adicionais. Após gerar a quinta cópia válida, verificar que as quatro mais recentes ficam disponíveis. Simular falha na geração da próxima cópia e verificar que as quatro anteriores permanecem disponíveis. Restaurar via internet listas, histórico e notas em outro aparelho. Em aparelho com dados, recuperar itens ausentes e preservar os existentes, inclusive IDs coincidentes com conteúdo diferente. Repetir a restauração e verificar ausência de duplicatas. Para um item recém-restaurado, verificar que a revisão remota mais recente é aplicada na próxima sincronização sem edição local e que ambas as versões ficam disponíveis quando há edição local.

#### EV-001 — Múltiplos intervalos

- **Fase** — evolução.
- **Origem** — FL-004, RN-009, RN-010.
- **Regras** — Em evolução, acrescentar intervalos ao mesmo registro sem avançar a rotação. Criar sessão separada permite outro tipo.
- **Aceite** — A proposta de somar intervalos inclui o cenário de 5 e 20 minutos com total de 25.

#### RF-010 — Preservação dos dados nas atualizações

- **Fase** — MVP e pós-MVP.
- **Origem** — RQ-004.
- **Regras** — Manter desde o MVP a mesma origem HTTPS, identificadores estáveis e esquema IndexedDB versionado. Migrar dados em transação e preservar a base anterior em caso de falha. Atualizar os arquivos da PWA sem limpar o banco.
- No pós-MVP, tornar a conta opcional também para instalações existentes. Ao vincular, incluir os dados locais no primeiro envio com os mesmos IDs. Preservar os registros durante falhas de autenticação ou envio. Em conta já existente, aplicar as regras de conflito e deduplicar reenvios.
- **Aceite** — Verificar a atualização de uma instalação real do MVP com listas, posição de rotação, sessões planejadas e avulsas, horários, notas, ordem de cadastro e rascunho aberto. Conferir os dados no uso local após a atualização. Repetir o teste sem internet e com falha de migração. Na versão com conta, verificar vínculo, reenvio e restauração em outro aparelho.

### Fluxos, estados e qualidade

- **Estudante.** No primeiro acesso, configura a primeira lista no tutorial. No Início, vê a próxima sessão ou o estado da lista ativa sem disciplinas, além do histórico. A partir daí, pode iniciar, retomar um rascunho, consultar detalhes e filtros, gerenciar listas ou acessar a orientação. No pós-MVP, deve encontrar o estado da sincronização, a ação de restauração e as versões a revisar quando houver divergência.
- **Sessão.** O rascunho tem tópico e início. Encerrar sem tipo mantém o rascunho disponível. Concluir persiste o fim e o tipo. A rotação avança apenas ao concluir a disciplina da vez. Na edição de uma concluída, a aplicação preserva a versão salva até obter um intervalo válido. A edição recalcula a duração sem repetir a conclusão.
- **Estados a especificar na interface.** Histórico vazio, filtros sem resultados, dados locais disponíveis sem conexão. No pós-MVP, alteração pendente, falha recuperável, conflito, backup ainda indisponível e restauração concluída ou interrompida.
- **Acessibilidade proposta.** Verificar rótulos, foco, navegação por teclado onde aplicável, leitor de tela, ampliação de texto, mensagens de validação e estados comunicados também por texto. Cobrir início e encerramento, consulta do histórico e, no pós-MVP, revisão de conflitos.
- **Desempenho.** Medir abertura do app, carregamento e filtragem do histórico, retomada com massa representativa. No pós-MVP, medir também a restauração. Definir volume de referência, dispositivos e metas depois de levantar a escala. Observar a duração de sincronizações e recuperações sem coletar conteúdo de estudo.

## 2. Como construir o sistema

### Arquitetura e integração propostas

A aplicação lê e grava em armazenamento persistente no aparelho. A camada de domínio concentra rotação, sugestão, intervalos e ordenação. A interface usa os resultados locais. No pós-MVP, uma fila persistente envia alterações quando houver conexão e um serviço remoto mantém dados por estudante, revisões e backups. A interface lê o estado da fila para indicar progresso, falha e divergência. A sessão e seus efeitos locais devem sobreviver a uma interrupção entre gravação e envio.

| ID | Alternativas e proposta | Consequências e validação |
| --- | --- | --- |
| DT-001 | **Definida.** Site público responsivo e instalável como PWA. React e TypeScript com Vite para uma aplicação de página única. | Uma base atende celular e desktop. A alternativa de TypeScript sem biblioteca reduz dependências, mas exige mais trabalho para manter formulários, histórico e revisão de conflitos. Renderização no servidor adicionaria operação sem uma necessidade do fluxo autenticado ou offline. [Vite](https://vite.dev/guide/) |
| DT-002 | **Definida para o pós-MVP.** Supabase gerenciado com PostgreSQL e autorização por titular via RLS. Usar operações remotas transacionais para aplicar revisões, deduplicar reenvios e ler alterações. | Uma API hospedada e mantida pela equipe daria mais controle operacional. O serviço gerenciado reduz o trabalho inicial. A aplicação mantém contrato próprio de sincronização e migrações SQL versionadas para limitar a dependência do provedor. Validar a concorrência na entrega E5. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) |
| DT-003 | **Definida.** IndexedDB com Dexie para registros e, no pós-MVP, fila. Workbox com service worker próprio para preparar os arquivos da PWA para uso offline. | Dexie simplifica transações e evolução do esquema em relação ao uso direto de IndexedDB. A mesma transação grava a sessão e seu avanço. No pós-MVP, inclui a alteração pendente. O cache do service worker guarda recursos da interface. [Dexie](https://dexie.org/docs/Dexie/Dexie.transaction%28%29) · [Workbox](https://developer.chrome.com/docs/workbox/precaching-with-workbox) |
| DT-004 | **Definida para o pós-MVP.** Supabase Auth para fornecer a identidade das operações remotas. O estudante pode começar e continuar localmente sem conta e vincular uma a qualquer momento. Sincronização, backup e acesso ao backup para restauração exigem autenticação. | A identidade recuperável vincula dados remotos ao estudante. Entrada e recuperação por e-mail confirmadas. Usar código temporário por e-mail como escolha técnica inicial, com teste de acesso em aparelho novo e de expiração do código. [Supabase Auth por e-mail](https://supabase.com/docs/guides/auth/auth-email-passwordless) |
| DT-005 | **Definida.** Vitest para regras de domínio e Playwright para fluxos em navegador. | Automatizar testes em Chromium, Firefox e WebKit. Validar instalação, atualização e reabertura offline em aparelhos reais. [Vitest](https://vitest.dev/guide/) · [Playwright](https://playwright.dev/docs/browsers) |

O projeto parte do zero, sem equipe, stack ou infraestrutura preexistente e sem prazo, orçamento ou escala definidos. A stack foi escolhida por delegação do usuário. Usar hospedagem estática HTTPS para o frontend. Fechar fornecedor de hospedagem, plano Supabase, região e custos quando houver premissas de operação. Referências consultadas em 01/12/2026. Fixar versões compatíveis no arquivo de dependências e no lockfile ao iniciar a implementação.

### Instalação, persistência e sincronização da PWA

- Publicar manifesto com nome, ícones, URL inicial e modo de exibição independente. Oferecer orientação de instalação conforme o navegador e manter o acesso pelo site sem instalação. A primeira matriz de validação proposta inclui Chrome no Android, Safari no iOS e Chrome ou Edge no desktop. Confirmar versões mínimas a partir dos resultados. [Instalação de PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing)
- Após o primeiro acesso conectado, disponibilizar a interface offline quando os arquivos essenciais estiverem em cache. Verificar reabertura sem rede pelo navegador e pelo ícone instalado. Solicitar persistência de armazenamento quando disponível, tratar falhas de gravação e informar a existência de alterações pendentes. Limpar os dados do site ou perder seu armazenamento pode remover registros ainda locais. [Cache offline](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching) · [Armazenamento do navegador](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- **Pós-MVP.** Verificar na abertura, no retorno à janela e na reconexão se há uma sincronização semanal pendente. A primeira sincronização ocorre ao vincular a conta. Depois, considerar a sincronização devida após sete dias desde a última conclusão bem-sucedida no aparelho. Executar na primeira oportunidade com rede e autenticação, mantendo pendências após falhas. O navegador controla quando pode executar tarefas com a PWA fechada, por isso a execução nesses sete dias depende de uma oportunidade de sincronizar. Exibir a última sincronização bem-sucedida e o estado dos dados pendentes. [Execução em segundo plano em PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation) Preservar a fila entre fechamentos e evitar envios concorrentes entre abas quando possível. O servidor deduplica reenvios mesmo se mais de uma aba enviar a mesma operação. Verificar em duas abas que apenas uma sessão local pode ficar aberta.
- Versionar o cache e validar atualização com rascunho conforme RF-010. No pós-MVP, testar também com fila pendente.
- **Pós-MVP.** Gerar cópias automáticas recuperáveis por estudante no produto. Criar uma cópia consistente da revisão remota após cada sincronização bem-sucedida que altere os dados no servidor. Identificar a cópia pela revisão remota e reprocessar falhas de geração sem duplicá-la. Manter as quatro cópias válidas mais recentes por estudante. Remover a mais antiga somente após confirmar a criação bem-sucedida da nova cópia. Ao restaurar, recuperar apenas os itens ausentes e manter os itens já presentes. Os backups operacionais do provedor atendem à recuperação do ambiente e têm política própria. [Backups do Supabase](https://supabase.com/docs/guides/platform/backups)

- **Pós-MVP.** Aplicar o vínculo conforme RF-008. Preservar IDs e registros locais em falhas de autenticação, envio ou resposta. Se a conta já tiver dados remotos, aplicar as regras de sincronização e manter revisões concorrentes disponíveis.

### Decisão técnica para o primeiro incremento de E5

- Guardar a lista ativa da conta como referência ao ID da lista e associá-la à revisão remota. Manter no aparelho a seleção efetiva para uso offline. Se houver uma sessão aberta, guardar a seleção recebida como pendente até o encerramento e preservar os vínculos dessa sessão.
- Aplicar a importação inicial em uma operação transacional por conta. Identificar a importação por uma chave de operação persistida antes do envio. Resolver os sufixos no servidor na ordem de cadastro das listas importadas, usando o ID como desempate. Num reenvio, retornar o resultado da primeira aplicação, com os mesmos nomes e IDs. Isso permite recuperar uma resposta perdida sem duplicar listas nem consumir outro sufixo.
- Gravar localmente a revisão, os nomes recebidos e a seleção em uma transação. Marcar a importação como concluída somente após essa gravação. Validar primeiro com dados fictícios e uma cópia de base anterior, incluindo vínculos e registros existentes. Depois, verificar dois aparelhos e duas contas em homologação.

### Evoluções futuras de distribuição

- **Android.** Uma versão futura poderá ser distribuída pela Play Store. Como proposta técnica, reutilizar a interface e o domínio web via Capacitor e integrar as duas versões públicas ao mesmo serviço de conta e sincronização. Validar armazenamento persistente, autenticação, migrações e publicação no Android antes de fechar o empacotamento.
- **Site LAN.** Em uma versão futura, gerar uma compilação web separada, sem configuração do Supabase, autenticação remota, sincronização externa ou dependências carregadas de fora da LAN. Servir os arquivos estáticos do SSD pela rede doméstica. Validar no modelo real do roteador se ele fornece hospedagem HTTP ou apenas compartilhamento de arquivos. Se fornecer apenas compartilhamento, usar um equipamento na LAN que execute um servidor HTTP e leia a compilação do SSD. A hospedagem estática entrega a interface. O serviço de dados requer um ambiente capaz de executar a aplicação e persistir os registros e backups.
- **Dados na LAN.** Cada aparelho mantém um histórico independente. A sincronização ocorre entre o navegador e um serviço de dados na LAN, em um espaço isolado para cada histórico. O serviço local mantém a cadência semanal e as quatro cópias automáticas válidas mais recentes de cada histórico. A restauração recupera itens ausentes do histórico escolhido e preserva os existentes. O SSD pode guardar os arquivos do site e, conforme a implantação, os dados e as cópias do serviço. Definir um mecanismo de identificação e recuperação local que funcione sem e-mail ou serviços externos. Para instalação como PWA e service worker em aparelhos da LAN, validar HTTPS com certificado confiável para esses aparelhos. Testar sem acesso à internet a abertura do site, o registro de sessões em dois dispositivos, o isolamento dos históricos, a sincronização semanal e a restauração de uma cópia. Manter o serviço de dados acessível apenas na LAN.

### Dados e integridade

| Entidade | Campos e relações propostos |
| --- | --- |
| Disciplina | ID estável, nome, categoria, cor e ordem de cadastro. Referenciada por listas e sessões vinculadas. |
| Lista e item | ID e cor da lista, itens ordenados por posição, ID próprio do item, disciplina referenciada e ID do item pendente quando houver. A seleção atual é uma preferência cujo alcance entre aparelhos deve ser confirmado. |
| Preferências locais | ID da lista ativa e conclusão da configuração inicial do tutorial. |
| Sessão | ID, estado, tópico em texto, tipo, início e término completos, notas e chave de ordem de registro. Guardar lista e disciplina nas sessões vinculadas, inclusive fora da vez. Nas avulsas, guardar o nome livre opcional em texto. Preservar registros ao remover um item da lista. Duração derivada dos horários. |
| Títulos reutilizáveis | Consultar títulos do histórico por ID de disciplina, com índice se necessário. Manter em cada sessão o título registrado. Nenhum vínculo de disciplina para avulsas. |
| Alteração e backup | ID de operação, entidade e revisão de origem. O backup traz identificador, versão do esquema e conjunto consistente de registros e referências. O avanço pertence à vez da rotação que motivou a sessão. Proposta de identificar essa vez por lista e ocorrência, distinguindo voltas sucessivas pelo mesmo item. |

- **Rotação.** Usar identidade do item pendente para sobreviver a mudanças de ordenação. Para sugerir ordem, distribuir a categoria mais numerosa em trechos circulares equilibrados entre os itens da outra, consumindo cada categoria na ordem de cadastro. Preservar a ordem se houver uma única categoria.
- **Horários.** Proposta de persistir instantes e informação de fuso ou deslocamento suficiente para reconstruir os horários informados. Usar a data de início registrada para o filtro por dia, inclusive quando o término cair no dia seguinte. Distinguir data efetiva, ordem de registro e revisão. Para sessões registradas offline, usar o instante de cadastro informado pelo aparelho, com desempate estável pelo ID da sessão. Preservar essa chave ao editar, sincronizar e restaurar. Usar a mesma chave no histórico padrão e na sugestão de tipo. Relógios divergentes podem inverter a ordem em que os cadastros de fato ocorreram. Testar dois aparelhos com relógios divergentes e horários iguais, variando a ordem de chegada. Validar travessia de meia-noite, mudanças de fuso, edição retrospectiva e valores incoerentes.
- **Conclusão.** Fazer a transição de rascunho para concluída e, quando a sessão corresponder à vez pendente, atualizar a rotação na mesma transação. No pós-MVP, incluir a alteração para envio. Reexecutar a mesma operação deve produzir o mesmo resultado. Aplicar o bloqueio de sessão aberta no domínio e na persistência local, inclusive entre abas que compartilham o armazenamento.
- **Concorrência entre aparelhos (pós-MVP).** Dois aparelhos desconectados podem iniciar e concluir sessões distintas. Ao sincronizar, preservar ambos os registros. Se as duas sessões concluíram a mesma vez da mesma lista, consolidar um único avanço. Verificar em ambas as ordens de envio, incluindo reenvio e nova volta pelo mesmo item. Se um aparelho remover a disciplina pendente enquanto outro conclui a sessão offline, preservar a sessão no histórico com sua disciplina original e seguir a lista sem o item removido. Aplicar a regra de sucessor sobrevivente do BRD e testar as duas ordens de chegada, inclusive quando a lista ficar vazia. Se o item concluído permanecer na lista após uma reordenação concorrente, preservar a sessão e avançar para o sucessor na nova ordem, com retorno ao primeiro quando necessário. Verificar as duas ordens de chegada. Por exemplo, ao concluir B de [A, B, C] enquanto a lista muda para [C, B, A], o próximo item é A.
- **Sincronização (pós-MVP).** Propor envio por operação identificada com revisão de origem e leitura incremental com cursor. O servidor restringe a leitura e a escrita ao titular e reconhece reenvios. Versões concorrentes da mesma sessão ficam disponíveis até a resolução. A decisão do estudante gera nova revisão. Se houver nova corrida durante a resolução, recarregar as versões relevantes. Sincronizar novamente exige preservar os efeitos únicos de conclusões já aceitas.
- **Restauração (pós-MVP).** Validar titularidade, versão do esquema e integridade das referências antes de integrar itens ausentes por ID. Preservar itens locais, reconciliar referências sem sobrescrever registros existentes e retomar com segurança após falha. Na próxima sincronização, aplicar a revisão remota mais recente a um item recuperado que ainda esteja intacto. Se houver edição local após a restauração, manter as duas versões disponíveis para revisão, sem sobrescrever a edição. Persistir a revisão de origem da cópia e verificar a existência de alteração local antes de aplicar a revisão remota. Testar os dois caminhos e a repetição da sincronização. Verificar restauração de lista vazia, dados mais novos no destino, repetição e falha no meio do processo.

### Segurança, privacidade e manutenção

- **Público.** O produto é de uso individual, sem previsão de uso escolar, e é uma ferramenta de estudo individual no Brasil, com acesso aberto a todas as idades e sem direcionamento ao público infantil. A referência anterior a 15 anos era ilustrativa. Se a legislação exigir participação de responsável para a conta em determinada faixa, oferecer a essa faixa o uso sem conta, desde que permitido. Validar como aplicar essa regra com coleta mínima. A direção de produto é oferecer uso local sem conta e uma conta opcional para sincronização e backup, sem fluxo de participação de responsáveis por padrão. A direção para o MVP e a revisão prévia à habilitação da conta constam em DT-006. [ECA Digital](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm) · [Orientações da ANPD](https://www.gov.br/anpd/pt-br/assuntos/eca-digital)
- **Uso local.** Manter os registros de estudo no aparelho até o estudante vincular uma conta. O uso local não requer e-mail nem envia registros de estudo ao servidor. Verificar em homologação, pela inspeção das requisições, que criar, editar e consultar registros no modo local não transmite o conteúdo. Inventariar separadamente os dados técnicos do acesso ao site e os logs dos provedores.
- **Conta, sincronização e backup (pós-MVP).** Tratar e-mail, identificador de conta e dados técnicos necessários à autenticação, recuperação e operação autorizada. Para sincronizar e restaurar, limitar o envio aos registros de estudo que o estudante salvou, como disciplinas, listas, tópicos, notas, horários e tipos, e aos identificadores e revisões necessários para manter a integridade e resolver conflitos. Explicar essa transmissão antes de vincular a conta. Limitar a coleta às finalidades essenciais do produto.
- **Responsável e contato.** Asher atua como controlador, na condição de pessoa física. Publicar o contato asher.ren.dev@gmail.com no aviso de privacidade para pedidos de acesso, correção e exclusão.
- **Coleta técnica.** Lançar sem anúncios, ferramentas de análise de terceiros ou gravação de navegação. Limitar os logs a segurança e diagnóstico, sem conteúdo de estudo. Revisar os logs gerados pela hospedagem e pelos provedores de autenticação e armazenamento.
- **Privacidade.** Documentar finalidade, base legal e retenção por categoria, inclusive para logs e cópias. Oferecer solicitação de exclusão no site. Na futura versão Android, incluir também a solicitação pelo aplicativo conforme as regras da loja. Manter até quatro cópias de estudo enquanto a conta estiver ativa. Ao excluir a conta, revogar o acesso e retirar imediatamente seus dados das restaurações disponíveis. Excluir os registros e backups remotos associados conforme os prazos aplicáveis. Definir o prazo de descarte de logs e cópias operacionais após selecionar os provedores e identificar as obrigações aplicáveis. Preservar os dados e as cópias locais. Permitir limpar o armazenamento local do app para apagar esses dados no dispositivo. Após a exclusão remota, bloquear reenvios da conta encerrada e impedir a recuperação dos dados excluídos por backup. Verificar os efeitos em dois dispositivos e em um aparelho offline que reconecte depois. Avaliar o melhor interesse de crianças e adolescentes por finalidade. [LGPD, art. 14](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm) · [Enunciado da ANPD](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes)
- **Controles.** No MVP, definir política de segurança de conteúdo. No pós-MVP, isolar dados por titular em todas as operações remotas, proteger trânsito e armazenamento, restringir o armazenamento e o acesso a tokens no navegador, validar a troca de conta em aparelho compartilhado e manter segredos no ambiente do serviço. Restringir acessos operacionais e evitar notas, tópicos, credenciais e conteúdo de backups em logs ou telemetria. Testar acesso cruzado, sessão expirada, recuperação de acesso e indisponibilidade remota.
- **Migrações.** Versionar armazenamento local, protocolo e backup. Testar aplicação de versão nova sobre dados existentes, com rascunho aberto e fila pendente. Garantir leitura ou migração de backup de versões suportadas e bloquear gravações incompatíveis com diagnóstico recuperável.

### DT-006 — Privacidade no lançamento brasileiro

**Estado.** Direção de produto aprovada por Asher. O MVP funciona localmente e a decisão etária da conta será retomada no pós-MVP.

- Manter o uso sem conta como caminho padrão, sem pergunta de idade na abertura. Confirmar que o navegador guarda os registros de estudo localmente e que a hospedagem trata apenas os dados técnicos necessários.
- No pós-MVP, oferecer conta opcional. Antes do vínculo, explicar em linguagem simples quais dados serão enviados, para que servem, como o backup funciona e como excluir a conta. Liberar o envio quando o estudante optar por vincular a conta e cumprir as condições de elegibilidade aplicáveis.
- Manter notas e histórico privados por padrão, com acesso remoto restrito ao titular. Limitar os logs e impedir a inclusão de notas, tópicos e credenciais. Verificar separação entre contas, recuperação, exclusão e bloqueio de restauração após exclusão.
- Na avaliação do ECA Digital, considerar a facilidade de acesso e a atratividade para adolescentes. Uso individual, conteúdo privado e ausência de interação entre usuários, publicidade e rastreamento reduzem a exposição. Avaliar se os riscos residuais são significativos, especialmente por notas livres poderem conter informações pessoais e por haver cópias no servidor. Documentar base legal e melhor interesse por finalidade. [Guia da ANPD](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-guia-que-esclarece-quem-deve-cumprir-e-quais-sao-as-responsabilidades-das-plataformas-na-protecao-de-criancas-e-adolescentes) · [Enunciado da ANPD](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes)
- **Decisão para o MVP.** Não implementar verificação etária. O MVP é uma ferramenta de estudo individual, sem conta e sem oferta de conteúdo, produto ou serviço impróprio, inadequado ou proibido para menores. O art. 9º do ECA Digital e o art. 26 do Decreto nº 12.880/2026 não indicam exigência de verificação para esse recorte. Essa conclusão se limita ao MVP e não encerra a análise dos deveres gerais de proteção. Retomar o enquadramento antes de habilitar conta, sincronização e backup. Se a conta exigir responsável para alguma faixa, oferecer a ela uso local quando permitido. [ECA Digital](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm) · [Decreto nº 12.880/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d12880.htm)

### DT-007 — Hospedagem e domínio

- **MVP** — Cloudflare Workers Static Assets para hospedar a PWA. Código em repositório público no GitHub. Asher informou em 03/12/2026 que criou a conta, o repositório e conectou o GitHub à Cloudflare. Validar a publicação dos arquivos gerados pelo Vite na primeira compilação verificável.
- **Domínio** — Asher solicitou o domínio asher-ren.com.br no Registro.br. A origem HTTPS canônica da PWA será `https://estudo-rotativo.asher-ren.com.br`. Aguardar a ativação do domínio, configurar o DNS na Cloudflare e validar o HTTPS antes da publicação. Manter essa origem nas atualizações para preservar o acesso ao IndexedDB (RF-010).
- **Pós-MVP** — Supabase para autenticação, PostgreSQL, sincronização e backups do produto (DT-002, DT-004, RF-008, RF-009).
- **Validação** — Inventariar logs e retenção após configurar a hospedagem. Preservar a política de lançamento sem ferramentas de rastreamento.
- **Referências** — [Cloudflare Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [Domínios personalizados](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Integração com Git](https://developers.cloudflare.com/workers/ci-cd/builds/)

### Critérios de entrada e conclusão

- **DoR.** Item associado a um requisito, com cenário verificável, dependências, dados necessários e decisões aplicáveis resolvidas. Usar dados fictícios na validação.
- **DoD.** Fluxo integrado ao aplicativo, critérios atendidos, testes pertinentes executados e revisão feita. Alterações de persistência incluem verificação de migração e recuperação. Alterações de interface incluem validação de acessibilidade do fluxo afetado.

## 3. Como disponibilizar e atualizar o software

| Entrega | Dependência | Verificação principal |
| --- | --- | --- |
| E1 — Base da PWA, listas e rotação | Stack local e origem de implantação | RF-001, RF-002 e validação inicial de RF-007/RF-010. Gravar um registro, reabrir offline e preservar o registro após atualizar. Testes unitários da distribuição circular, preservação e remoção do pendente, fechamento do ciclo e listas independentes. |
| E2 — Registro e histórico offline | E1 | RF-003 a RF-005 e RF-007. Testes de transação, edição de intervalo, nota no limite e acima do limite, persistência após fechamento, combinação de filtros e ordem por cadastro mais recente. |
| E3 — Tutorial e qualificação do MVP | E2 | RF-006 e verificação ponta a ponta de RF-001 a RF-007 e RF-010, incluindo atualização da PWA e preservação de dados locais. |
| E4 — Contas (pós-MVP) | MVP aprovado. Resolver PT-002 antes de habilitar contas em produção. | Conta opcional com entrada e recuperação por código temporário por e-mail (DT-004). Testar acesso em aparelho novo, expiração do código, saída e preservação dos registros locais em caso de falha de autenticação. Os registros de estudo permanecem no aparelho durante esta entrega. |
| E5 — Sincronização, backup e restauração (pós-MVP) | E4 validada, decisões de PT-007 e migração dos registros locais verificadas | RF-008, RF-009 e RF-010. Testar primeiro envio com conta nova e existente, fila persistente, sincronização semanal entre aparelhos, reenvio, conflitos, isolamento, retenção das quatro cópias válidas mais recentes e restauração. |

### Etapa de segurança de E4 e E5

Iniciar com E4 e repetir as verificações em E5 antes de publicar cada entrega. Registrar os riscos, os controles aplicados, a evidência dos testes e o responsável pela resposta a incidentes.

1. **Desenvolvimento.** Mapear riscos para contas, sessões autenticadas e registros de estudo. Usar ambientes separados e dados fictícios. Manter credenciais privilegiadas no servidor ou no gerenciador de segredos do CI. Revisar dependências, permissões e configurações versionadas.
2. **Homologação e publicação.** Verificar HTTPS, política de segurança de conteúdo e ausência de segredos nos arquivos públicos e nos logs. Em E4, testar expiração de códigos, limites de tentativas e reenvios, encerramento da sessão no aparelho e troca de conta. Em E5, testar com duas contas o isolamento por RLS e a autorização das operações de sincronização, backup e restauração. Corrigir falhas que comprometam a autenticação ou exponham dados antes de liberar a entrega.
3. **Operação.** Acompanhar tentativas abusivas e falhas de acesso sem registrar códigos, credenciais, notas ou tópicos de estudo. Manter um procedimento para revogar sessões, rotacionar credenciais, corrigir vulnerabilidades e responder a incidentes. Revisar os controles após incidentes e mudanças na autenticação, nas permissões ou na publicação.

- **Ambientes.** Desenvolvimento local para domínio, persistência e testes. Homologação isolada para validar dois aparelhos e simular interrupções e migrações. Produção com credenciais próprias e acesso operacional limitado.
- **Integração.** Propor automação de compilação, análise estática, testes de domínio, integração e contratos. Verificar a versão candidata também em aparelhos representativos. Distribuir a PWA pública pela URL HTTPS. Testar a instalação, a atualização e a reabertura offline. A qualificação da Play Store e a implantação doméstica pertencem às respectivas evoluções. Executar a checagem de tipos separadamente da compilação do Vite.
- **Publicação e recuperação.** Aprovar uma versão candidata com RF-001 a RF-007 e RF-010 verificados. Coordenar mudanças de serviço e cliente para que versões suportadas possam coexistir. Testar recuperação antes de publicar. Se houver falha após migrar dados, preferir correção compatível ou retorno a versão que consiga ler o esquema e os dados atuais.
- **Operação.** No MVP, verificar falhas de gravação e atualização sem coletar conteúdo de estudo. No pós-MVP, monitorar erros de sincronização, fila pendente, conflitos, falhas de backup e restauração e compatibilidade de versões. Definir responsáveis, retenção de cópias operacionais, perda tolerável de dados e tempo esperado de recuperação. Orçar hospedagem, banco, autenticação e backups quando houver volume e política de retenção definidos.

## 4. Revisão e aprovação

**Sequência do pós-MVP (06/12/2026).** Asher definiu contas como primeira entrega (E4), seguidas por sincronização, backup e restauração (E5).

**Homologação local de E4.** Asher confirmou a chegada do código por SMTP, a criação da conta em janela anônima e o acesso à mesma conta em janela normal. Também confirmou a expiração do código, o bloqueio após solicitações repetidas, a saída com preservação dos registros locais e a retomada da confirmação após recarregar a página (`41cd2a7`). Confirmou ainda a edição de nomes de disciplinas (`3578d1a`). A ativação pública de contas segue condicionada à resolução de PT-002.

**Validação local do primeiro incremento de E5 (06/12/2026).** Asher confirmou no Perfil a conclusão da importação inicial e da consulta de revisões, com as revisões recebidas salvas no aparelho. A CLI confirmou as migrações `20261206000100` e `20261206000200` aplicadas no Supabase local. A evidência cobre o recebimento, e a aplicação das revisões aos registros locais segue em desenvolvimento.

**Aprovação do primeiro incremento de E5 na revisão 0.22.** Asher aprovou em 06/12/2026, na conversa do projeto, a importação inicial transacional, o tratamento de reenvios e a aplicação da lista ativa da conta conforme o BRD 0.19. As decisões restantes de E5 seguem registradas em PT-007.

**Aprovação da revisão 0.21.** Após a revisão final, Asher confirmou os vínculos de lista e disciplina no estudo antecipado. RF-002 cobre a preservação da vez pendente, e RF-003 cobre a sugestão de tipo a partir do histórico da disciplina. As verificações de execução e lançamento continuam previstas no WPRD.

**Revisão 0.21.** Incorpora as regras de primeiro acesso, sessão avulsa, estudo fora da vez e cores de disciplinas para o MVP.

**Revisão 0.20.** Atualiza RF-005 e E2 para refletir a revisão do histórico. A revisão consolidada aguarda validação.

### Pendências por fase

| ID | Pergunta | Impacto |
| --- | --- | --- |
| PT-002 | Validar requisitos de privacidade e proteção de menores no Brasil, incluindo a incidência da aferição etária, da supervisão e do vínculo com responsável nesta PWA. | Define a jornada da conta e as condições de lançamento. Acesso aberto, uso sem conta para a faixa afetada quando permitido, recuperação por e-mail e coleta mínima estão confirmados. Validar as faixas e o mecanismo aplicáveis. |
| PT-006 | MVP — confirmar ativação do domínio, configurar DNS, validar a primeira compilação na integração Cloudflare–GitHub e validar o HTTPS no subdomínio definido em DT-007. Depois da configuração, inventariar logs e definir o prazo de descarte, fixar versões e matriz de navegadores, definir massa e metas de desempenho. | Decisões de implementação e publicação. A origem estável atende a RF-010. |
| PT-007 | Pós-MVP — confirmar plano e região do serviço, compatibilidade do protocolo e metas de recuperação. | O alcance da lista selecionada foi aprovado no BRD 0.19. As demais decisões da E5 seguem abertas. |
| PT-008 | LAN futura — validar hospedagem HTTP, ambiente do serviço de dados e recuperação de históricos locais. | Decisões da implantação LAN. |

PT-001, PT-003, PT-004 e PT-005 foram encerradas. PT-002 permanece aberta para o enquadramento da conta no pós-MVP e a documentação dos deveres gerais de privacidade da PWA. A avaliação orienta o fluxo de conta e os critérios de lançamento. Conforme o guia da ANPD de 28/10/2026, documentar conjuntamente a probabilidade e a atratividade do uso por menores, a facilidade de acesso e a existência de riscos significativos. No modo local, considerar acesso pelo site e dados que permanecem no navegador. Na conta, avaliar também e-mail, notas livres, sincronização, retenção e acesso indevido. Registrar quais deveres incidem em cada fluxo antes de decidir se é preciso aferir idade ou envolver responsáveis. [Guia da ANPD](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-fornecedores-de-produtos-ou-servicos-de-tecnologia-da-informacao.pdf)

**Verificação inicial.** FL-001 a FL-005 e RN-001 a RN-017 estão mapeados. RQ-001 a RQ-004 têm cenários de verificação. RN-009 e RN-010 permanecem vinculadas à evolução de múltiplos intervalos. Os critérios de concorrência, restauração e consulta foram registrados. A avaliação de privacidade permanece pendente.

**Histórico.** A versão 0.1 registra requisitos verificáveis, propostas técnicas e questões abertas a partir do BRD 0.15. A versão 0.2 define a PWA e a stack, e registra os critérios de validação web. A versão 0.3 registra as decisões sobre conta, público e sessões concorrentes. A versão 0.4 registra o lançamento no Brasil, o acesso por e-mail, a remoção concorrente, o backup automático e a sincronização semanal. A versão 0.5 registra a retenção das quatro cópias, a regra de reordenação concorrente e o filtro pela data de início. A versão 0.6 registra a ordenação dos cadastros offline e o tratamento de revisões remotas após a restauração. A versão 0.7 confirma a ordenação do histórico, a busca por tópico e os gatilhos de sincronização inicial e backup. A versão 0.8 registra o público de todas as idades, a coleta mínima e os dados tratados em cada modo de uso. A versão 0.9 corrige o público-alvo para estudantes a partir de 15 anos e distingue segmentação de uma eventual restrição etária de acesso. A versão 0.10 esclarece que 15 anos era um exemplo, registra a política de conta e exclusão e acrescenta as distribuições Android e LAN. A versão 0.11 confirma históricos independentes por aparelho com sincronização, backup e restauração operados na LAN. A versão 0.12 limita o primeiro lançamento à PWA pública hospedada e adia Android e LAN. A versão 0.13 registra o controlador e o canal de privacidade, a ausência de rastreamento e os critérios de retenção e exclusão. A versão 0.14 propõe a decisão DT-006 para os fluxos local e com conta no lançamento brasileiro. A versão 0.15 registra a aprovação da direção de privacidade, adia as funções remotas para o pós-MVP e inclui a preservação de dados nas atualizações. A versão 0.16 alinha as fases ao BRD 0.16 e consolida requisitos, entregas e pendências. A versão 0.17 registra Cloudflare para o frontend e Supabase para o pós-MVP. A versão 0.18 registra o pedido do domínio principal, a origem canônica da PWA e as pendências de publicação. A versão 0.19 registra a integração Cloudflare–GitHub informada por Asher.

**Aprovação.** Asher confirmou em 02/12/2026, na conversa do projeto, a concordância com as decisões apresentadas na versão 0.15 para o MVP. Conta, sincronização, backup e restauração remotos permanecem no pós-MVP, com a análise de elegibilidade da conta em aberto.
