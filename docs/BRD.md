# Business Record Decision (BRD)

**Projeto:** App Estudo Rotativo (nome de trabalho)  
**Versão:** 0.15  
**Estado:** Aprovado  
**Data:** 01/12/2026  
**Fontes:** Entrevista de negócio e respostas de Asher à validação da versão 0.13, de 01/12/2026.

## 1. Contexto e problema

- **Problema e contexto:** Ao voltar a estudar, o estudante pode esquecer qual disciplina estudou por último, que conteúdo abordou e onde parou. Também pode perder os rascunhos produzidos durante o estudo.
- **Público-alvo:** Estudantes de qualquer idade. Usos específicos para pesquisadores ficam como possibilidade futura.
- **Resultado esperado:** Ao abrir o app, o estudante identifica a próxima área do conhecimento a estudar. Ao encerrar uma sessão, registra o que estudou e até onde avançou. Pode consultar as anotações anteriores para retomar o estudo.

## 2. Escopo e delimitação

- **Dentro do escopo da primeira versão:** Listas de estudo selecionáveis e reutilizáveis, rotação sequencial por lista, acesso direto ao registro, sessões planejadas e avulsas, um intervalo por sessão com horários editáveis, histórico geral com filtros, consulta e registro de sessões offline, backup com restauração e sincronização entre aparelhos.
- **Sugestão de tipo:** Na primeira versão, o app sugere o tipo oposto ao da última sessão concluída da mesma disciplina pela ordem de cadastro. Usar a data efetiva do estudo como referência fica para uma evolução.
- **Evolução do histórico:** Filtrar pela disciplina da sessão planejada atual. Se a próxima disciplina for Matemática, a visualização mostra todas as sessões de Matemática, com os registros mais recentes por ordem de cadastro primeiro.
- **Evolução da consulta por disciplina:** Exibir cada disciplina já estudada uma única vez e reunir seus tópicos em um só lugar, independentemente das listas em que ela foi usada.
- **Fora da primeira versão:** Vários intervalos no mesmo registro, gráficos e métricas por tópico, guarda de PDFs, links e imagens e tratamento de sessões consideradas inválidas por exclusão ou substituição.

## 3. Requisitos de negócio

### Glossário

- **Disciplina:** Área de estudo cadastrada pelo estudante, como Matemática ou Redes de Internet, que pode ser usada em várias listas. No cadastro, o estudante a classifica como Humanas ou Exatas.
- **Lista de estudo:** Organização ordenada de disciplinas cadastradas que o estudante pode selecionar, reorganizar e reutilizar. Cada lista mantém seu próprio ponto na rotação.
- **Rotação:** Avanço sequencial na lista após concluir uma sessão planejada, com retorno ao primeiro item após o último.
- **Sessão:** Período de estudo registrado com tópico, início, término e tipo. A sessão planejada tem disciplina e lista de origem. A avulsa é independente de ambas.
- **Rascunho:** Registro de uma sessão iniciada e ainda em andamento. O estudante pode definir seu tipo até o encerramento.
- **Tópico:** Título ou assunto obrigatório da sessão, como Modelo OSI em Redes de Internet. Pode ser reutilizado nas sessões da mesma disciplina.
- **Tipo:** Classificação teórica ou prática conforme o objetivo da sessão. Humanas e Exatas classificam disciplinas.
- **Notas:** Texto livre opcional de até 500 caracteres sobre o que foi estudado, aprendido ou onde o estudante parou.
- **Duração:** Tempo de estudo calculado a partir das datas e horas informadas para início e término.
- **Ordem de registro:** Sequência em que os registros foram cadastrados, independente da data efetiva do estudo.

### FL-001 — Registrar o estudo

- **Como funcionava na planilha:** O estudante consultava a última área estudada e a próxima da sequência. Ao iniciar, preenchia a área, o horário de início e o tipo. Ao terminar, preenchia o horário de fim e escrevia um resumo em texto simples, normalmente com 200 a 500 caracteres. A planilha também mantinha a data e a duração. Os registros eram iniciados no momento do estudo, sem lançamentos retroativos na rotina descrita.
- **Como deve funcionar:** O estudante pode ir direto da indicação da próxima sessão ao registro. Para iniciar, é obrigatório informar o tópico como título, assunto ou tema da sessão. Pode digitar um título novo ou selecionar um usado na mesma disciplina, como Modelo OSI em Redes de Internet. No encerramento, as notas em texto simples são opcionais.
- **RN-001 — Tipo da sessão:** O estudante pode iniciar uma sessão planejada ou avulsa sem escolher o tipo. Para concluir o registro, deve informar um único tipo, teórico ou prático. Sem tipo, a sessão continua em andamento. Uma sessão teórica busca aprofundar conhecimentos e pode incluir pequenas aplicações. Uma sessão prática busca aplicar o conhecimento ou construir algo.
- **RN-005 — Horários da sessão:** O app registra automaticamente a data completa e a hora de início e de término e calcula a duração, inclusive quando a sessão atravessa a meia-noite. O estudante pode corrigir as datas e horas posteriormente. A duração acompanha a correção.
- **RN-006 — Sessão em andamento:** Ao fechar e reabrir o app, o estudante encontra a sessão em andamento. A duração curta, por si só, permite encerrar e guardar a sessão. Excluir ou substituir um registro considerado inválido fica para avaliação futura.
- **RN-013 — Notas:** As notas são opcionais, em texto simples e com até 500 caracteres.
- **RN-015 — Conferência das datas:** Se o término informado for anterior ao início, o app pede que o estudante confirme se o estudo atravessou a meia-noite. Se confirmar, o estudante informa as datas correspondentes. O registro só é salvo com datas e horas coerentes.
- **RN-016 — Uma sessão em andamento:** Enquanto houver uma sessão aberta, o estudante deve encerrá-la antes de iniciar outra ou fazer alterações nas listas, incluindo trocar a lista selecionada.
- **Registro de estudo passado:** O estudante usa o fluxo normal de registro e corrige a data e hora de início e de término para quando o estudo ocorreu. Pode fazer a correção logo após criar o registro ou mais tarde.

### FL-002 — Consultar registros para retomar o estudo

- **Como deve funcionar:** A tela inicial mostra o histórico abaixo da indicação da próxima sessão. Cada item resumido mostra tópico, tipo e, nas sessões planejadas, a disciplina. Ao abrir o item, o estudante vê essas informações e as notas, com uma ação para abrir o registro completo, que inclui datas, horários e duração. O estudante pode combinar filtros por disciplina, tópico, tipo e data específica.
- **Critério de aceite preliminar:** Dada uma sessão teórica de Redes de Internet sobre Modelo OSI, com 30 minutos de duração e notas salvas, o estudante consegue encontrá-la combinando filtros de área, tópico e tipo. Ao abrir o item, vê as notas e consegue acessar o registro completo.
- **RN-002 — Histórico geral:** O histórico inicial reúne sessões independentemente da lista selecionada.
- **RN-011 — Ordenação do histórico:** O padrão mostra as sessões cadastradas mais recentemente primeiro. O estudante também pode ordenar por data de estudo ou duração.

### FL-003 — Identificar o próximo estudo

- **Como funcionava na planilha:** O estudante escolhia as áreas, organizava a lista intercalando Humanas e Exatas e depois seguia a sequência.
- **Como deve funcionar:** No primeiro acesso, o estudante cadastra as disciplinas da lista e marca cada uma como Humanas ou Exatas, na ordem que preferir. Ao finalizar a inclusão, o app sugere uma sequência que intercala as categorias. O estudante revisa a proposta, pode reordenar manualmente e confirma a lista. A tela inicial apresenta um acesso direto à primeira sessão, por exemplo, **Sessão planejada: Redes de Internet**. O estudante pode criar outras listas, escolher qual usar e voltar às anteriores.
- **RN-003 — Sequência da lista:** A ordem configurada determina a próxima sessão. Ao concluir uma sessão planejada, a rotação avança para o próximo item, inclusive se o registro se referir a um estudo passado. Após o último, volta ao primeiro.
- **RN-004 — Sessão avulsa:** O estudante pode iniciar uma sessão avulsa pelo mesmo acesso usado para iniciar uma sessão planejada, inclusive quando ainda não criou uma lista ou quando a lista está vazia. A sessão fica sem vínculo com disciplina ou lista e aparece no histórico geral. Ao concluí-la, a próxima sessão planejada permanece pendente, quando houver.
- **RN-007 — Retomada da lista:** Ao trocar de lista ou reordenar uma lista, o estudante mantém o item que estava pendente. Pode escolher voltar ao primeiro item da ordem atual.
- **RN-008 — Organização da lista:** O app distribui Humanas e Exatas para evitar, quando possível, longas sequências da mesma categoria, considerando também a passagem do último item para o primeiro. Dentro de cada categoria, a sugestão mantém a ordem de cadastro das disciplinas. Quando houver apenas uma disciplina de uma categoria, o app pode posicioná-la no meio da lista sugerida. A ordem confirmada pelo estudante determina a próxima disciplina.
- **Critério de aceite da ordenação:** Com sete disciplinas de Humanas e três de Exatas, os três trechos de Humanas entre disciplinas de Exatas no ciclo têm tamanhos 2, 2 e 3. A revisão permite ajustar a ordem sugerida antes de confirmar.
- **RN-014 — Sugestão de tipo:** Quando a disciplina planejada tem sessões concluídas, o app sugere o tipo oposto ao da última sessão concluída pela ordem de registro. O estudante pode manter a sugestão ou escolher outro tipo. Na primeira sessão da disciplina, ele escolhe o tipo.
- **RN-017 — Reutilização entre listas:** O estudante pode incluir uma disciplina já cadastrada em qualquer lista. As listas compartilham a disciplina, seus tópicos reutilizáveis e o histórico que fundamenta a sugestão de tipo. A rotação é controlada por lista.
- **Critério de aceite do compartilhamento:** Se duas listas incluem a disciplina Matemática e a última sessão cadastrada de Matemática na primeira lista foi prática, a próxima sessão planejada de Matemática na segunda lista sugere teoria. O estudante também pode reutilizar um tópico registrado na primeira lista.
- **Requisito de orientação:** O app oferece um tutorial para criar e configurar uma lista, iniciar e encerrar uma sessão e consultar as notas.
- **Critério de aceite da rotação:** Dada uma lista na ordem Redes, Português e Matemática, ao concluir Redes o app indica Português. Se o estudante fizer uma sessão avulsa com o tópico Conversação em inglês, Português continua como próxima. Ao concluir Matemática na sequência planejada, o app volta a indicar Redes.
- **Critério de aceite da sugestão:** Se a última sessão concluída de Redes foi teórica, quando Redes for a próxima disciplina planejada, o app indica prática. O estudante pode escolher teoria ao registrar a sessão.
- **RN-012 — Remoção da disciplina pendente:** Se a próxima disciplina for removida, o app percorre a sequência anterior a partir do item removido e indica a primeira disciplina que ainda estiver na lista, voltando ao início quando necessário. Se a lista ficar vazia, fica sem sessão planejada.

### FL-004 — Continuar uma sessão em vários intervalos (evolução)

- **Necessidade:** Voltar a um estudo interrompido, inclusive dias depois. Exemplo da entrevista: uma sessão de Alemão foi interrompida após cinco minutos e só pôde ser finalizada dois dias depois. O estudante deve poder registrar os cinco minutos efetivamente estudados.
- **RN-009 — Efeito na rotação:** Continuar ou estender uma sessão anterior mantém a sugestão atual da lista.
- **RN-010 — Continuar ou criar uma sessão:** Continuar acrescenta um novo intervalo de estudo ao mesmo registro. Criar uma sessão gera um registro separado e permite escolher outro tipo, como fazer teoria após uma sessão prática.
- **Proposta a validar:** Exibir a primeira abertura e o último encerramento como datas do registro e calcular o tempo dedicado pela soma dos intervalos estudados. Dois intervalos de 5 e 20 minutos, em dias diferentes, resultam em 25 minutos. Se o estudante voltar apenas para encerrar, registra os 5 minutos que estudou.
- **Delimitação:** Na primeira versão, o estudante pode recuperar a sessão aberta, encerrar e corrigir os horários de seu único intervalo. O fluxo com vários intervalos fica para uma evolução. A substituição e a exclusão de sessões inválidas também foram adiadas.

### FL-005 — Consultar e preservar informações

- **RQ-001 — Uso offline:** Sem conexão, o estudante pode consultar listas, histórico e notas disponíveis no aparelho e iniciar, encerrar e editar sessões.
- **RQ-002 — Backup e sincronização:** A primeira versão permite fazer backup e sincronizar os dados entre aparelhos com conexão à internet.
- **RQ-003 — Restauração:** Ao trocar ou perder o aparelho, o estudante pode restaurar listas, histórico e notas a partir de um backup, com conexão à internet.
- **Conflito de sincronização:** Se dois aparelhos alterarem offline a mesma sessão, o estudante pode revisar as duas versões e corrigir o registro ou escolher qual versão prevalece.
- **Restauração com registros existentes:** A restauração preserva os itens já existentes no aparelho e recupera os itens ausentes do backup.
- **Critério de aceite offline:** Com uma lista disponível no aparelho e sem internet, o estudante consegue iniciar uma sessão, encerrá-la com notas, corrigir seus horários e consultar o registro no histórico. Com conexão, o registro pode ser sincronizado com outro aparelho.
- **Critério de aceite da restauração:** Dado um backup com listas, sessões e notas, o estudante consegue restaurar essas informações em outro aparelho conectado à internet.

## 4. Revisão e aprovação

- **Histórico:** A versão 0.1 registra o problema, o público e o resultado esperado. A versão 0.2 incorpora a planilha, os tópicos e o histórico inicial. A versão 0.3 detalha a rotina, a classificação pelo objetivo, a consulta com filtros e a indicação do próximo estudo. A versão 0.4 registra as listas selecionáveis, o avanço sequencial e o tratamento da sessão avulsa.
- **Histórico da versão 0.5:** Registra a retomada e o reinício das listas, a alternância entre teoria e prática, os horários editáveis e o cenário de estudo interrompido.
- **Histórico da versão 0.6:** Corrige a organização da lista para Humanas e Exatas, registra a escolha do tipo por sessão, confirma título obrigatório e notas opcionais e detalha a retomada por intervalos.
- **Histórico da versão 0.7:** Registra o cadastro por categoria, a ordenação sugerida com revisão manual, a escolha do tipo e o adiamento da sugestão automática e do tratamento de sessões inválidas.
- **Histórico da versão 0.8:** Registra a ordenação circular, inclui sessões avulsas na primeira versão e adia múltiplos intervalos, gráficos e armazenamento de materiais.
- **Histórico da versão 0.9:** Registra a preservação da ordem de cadastro dentro de cada categoria, a remoção da disciplina pendente, a ordem padrão do histórico e a reutilização de tópicos.
- **Histórico da versão 0.10:** Define a consulta ao histórico, a ordenação e o ponto de entrada da sessão avulsa.
- **Histórico da versão 0.11:** Inclui a sugestão de tipo na primeira versão, define a sessão avulsa sem disciplina ou lista e confirma datas completas e notas de até 500 caracteres.
- **Histórico da versão 0.12:** Confirma estudantes como público inicial, inclui acesso offline, backup e sincronização e registra o uso de datas editáveis para estudos passados.
- **Histórico da versão 0.13:** Confirma o registro e a edição de sessões offline e a restauração de listas, histórico e notas a partir de um backup.
- **Revisão:** O escopo, os fluxos e as regras da primeira versão foram revisados quanto à consistência com a entrevista. Os critérios exemplificam a ordenação circular, a consulta ao histórico, a sugestão de tipo, o uso offline e a recuperação dos dados.
- **Histórico da versão 0.14:** Incorpora a revisão solicitada por Asher em 01/12/2026, inclui o glossário e registra o filtro futuro pela disciplina sugerida.
- **Histórico da versão 0.15:** Confirma a sugestão simples na primeira versão, o compartilhamento de disciplinas entre listas e a consulta consolidada por disciplina como evolução.
- **Interpretação do formulário:** No item 4.1, a exigência de preencher os campos ao encerrar foi aplicada aos campos obrigatórios, mantendo as notas opcionais conforme o item 3.5.
- **Aprovação:** Asher aprovou a versão 0.15 em 01/12/2026, na conversa do projeto, como base para o PRD.
