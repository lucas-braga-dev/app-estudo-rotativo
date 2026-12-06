# Business Record Decision (BRD)

**Projeto:** App Estudo Rotativo (nome de trabalho)\
**Versão:** 0.19\
**Estado:** Aprovado\
**Data:** 06/12/2026\
**Revisão de escopo:** Lista ativa e importação de dados ao vincular a conta no pós-MVP.\
**Fontes:** Entrevista de negócio e decisões de Asher na conversa do projeto.

## 1. Contexto e problema

Estudantes de qualquer idade precisam saber o que estudar a seguir e recuperar o conteúdo, o ponto de parada e as anotações das sessões anteriores. No fluxo anterior, o estudante organizava uma planilha intercalando Humanas e Exatas. Ao começar, preenchia disciplina, início e tipo. Ao terminar, preenchia o horário final e um resumo em texto simples, geralmente de 200 a 500 caracteres. A planilha mantinha data e duração, e os registros eram iniciados no momento do estudo.

## 2. Escopo e delimitação

- **Primeira versão.** Listas reutilizáveis com rotação e sugestão de tipo, sessões planejadas e avulsas com um intervalo editável, histórico com filtros, tutorial e uso offline. A primeira entrega é uma PWA hospedada, sem conta. Atualizações preservam os registros existentes (RQ-004).
- **Pós-MVP.** Conta opcional para backup, restauração e sincronização entre aparelhos. Android pela Play Store e implantação residencial em LAN ficam para evolução.
- **Evoluções da consulta.** Filtrar o histórico pela disciplina planejada, com os cadastros mais recentes primeiro. Reunir os tópicos de cada disciplina estudada em uma visão única, independentemente das listas.
- **Demais evoluções.** Sugerir o tipo pela data efetiva do estudo, permitir vários intervalos por sessão, oferecer gráficos e métricas por tópico e guardar PDFs, links e imagens. Usos específicos para pesquisadores e exclusão ou substituição de sessões inválidas ficam para avaliação futura.

## 3. Requisitos de negócio

### Glossário

- **Disciplina:** Área de estudo compartilhada entre listas, como Matemática, classificada no cadastro como Humanas ou Exatas.
- **Lista de estudo:** Sequência de disciplinas com ponto de rotação próprio.
- **Rotação:** Avanço sequencial na lista ao concluir a disciplina pendente, com retorno ao primeiro item após o último.
- **Sessão:** Período de estudo registrado com tópico, início, término e tipo. A sessão vinculada tem disciplina e lista de origem e pode ocorrer na vez da disciplina ou fora dela. A sessão avulsa é registrada no histórico geral sem vínculo com disciplina ou lista.
- **Rascunho:** Registro de uma sessão iniciada e ainda em andamento.
- **Tópico:** Título ou assunto obrigatório da sessão, como Modelo OSI em Redes de Internet. Pode ser reutilizado nas sessões da mesma disciplina.
- **Tipo:** Classificação teórica ou prática conforme o objetivo da sessão.
- **Notas:** Texto opcional sobre o que foi estudado, aprendido ou onde o estudante parou.
- **Duração:** Tempo de estudo calculado a partir das datas e horas informadas para início e término.
- **Ordem de registro:** Sequência em que os registros foram cadastrados, independente da data efetiva do estudo.

### FL-001 — Registrar o estudo

- **Início.** O estudante acessa o registro pela indicação da próxima sessão. Para iniciar, informa um tópico novo ou reutiliza um título da mesma disciplina.
- **RN-001 — Tipo da sessão:** O estudante pode iniciar uma sessão planejada ou avulsa sem escolher o tipo. Para concluir o registro, deve informar um único tipo, teórico ou prático. Sem tipo, a sessão continua em andamento. Uma sessão teórica busca aprofundar conhecimentos e pode incluir pequenas aplicações. Uma sessão prática busca aplicar o conhecimento ou construir algo.
- **RN-005 — Horários da sessão:** O app registra automaticamente a data completa e a hora de início e de término e calcula a duração, inclusive quando a sessão atravessa a meia-noite. O estudante pode corrigir as datas e horas posteriormente. A duração acompanha a correção.
- **RN-006 — Sessão em andamento:** O app recupera a sessão em andamento ao reabrir. Sessões curtas também podem ser encerradas e salvas.
- **RN-013 — Notas:** As notas são opcionais, em texto simples e com até 500 caracteres.
- **RN-015 — Conferência das datas:** Se o término informado for anterior ao início, o app pede que o estudante confirme se o estudo atravessou a meia-noite. Se confirmar, o estudante informa as datas correspondentes. O registro só é salvo com datas e horas coerentes.
- **RN-016 — Uma sessão em andamento:** Enquanto houver uma sessão aberta, o estudante deve encerrá-la antes de iniciar outra ou fazer alterações nas listas, incluindo trocar a lista selecionada.
- **Registro de estudo passado:** O estudante usa o fluxo normal de registro e corrige a data e hora de início e de término para quando o estudo ocorreu. Pode fazer a correção logo após criar o registro ou mais tarde.

### FL-002 — Consultar registros para retomar o estudo

- **RN-002 — Histórico geral:** A tela inicial reúne sessões de todas as listas e avulsas abaixo da próxima sessão. Cada cartão mostra o tópico e o destaque visual correspondente. Ao abrir um item, o estudante vê o tipo, a disciplina ou o nome livre quando houver, as notas, as datas, os horários e a duração.
- **Filtros e aceite.** O estudante pode combinar tópico, disciplina estudada e data de início. Por exemplo, encontra uma sessão de Redes de Internet sobre Modelo OSI e acessa seu tipo, notas e duração de 30 minutos.
- **RN-011 — Ordenação do histórico:** No MVP, mostrar as sessões cadastradas mais recentemente primeiro. A ordenação selecionável por data de estudo ou duração fica para evolução.

### FL-003 — Identificar o próximo estudo

- **Criação e seleção.** No primeiro acesso, o tutorial é obrigatório. Para chegar ao Início, o estudante confirma uma lista ativa com ao menos uma disciplina, classificada como Humanas ou Exatas. Pode cadastrar várias, revisar a ordem sugerida e ajustá-la antes de confirmar. O Início indica a primeira disciplina. Depois, o estudante pode criar, selecionar e retomar outras listas.
- **RN-003 — Sequência da lista:** A ordem configurada determina a próxima sessão. Concluir uma sessão da disciplina pendente avança para o próximo item, inclusive em um registro de estudo passado. Após o último, volta ao primeiro. Se estudar outra disciplina da lista ativa, a sessão é registrada nessa lista e o item pendente é preservado.
- **RN-004 — Sessão avulsa:** A sessão avulsa fica disponível depois da conclusão do tutorial, desde que haja uma lista ativa, inclusive se ela estiver vazia. O estudante pode escolher Avulsa ou digitar o nome de uma disciplina fora da lista ativa. O nome livre fica no registro do histórico, sem cadastrar ou vincular uma disciplina nem vincular o registro à rotação da lista. A conclusão preserva o item pendente, quando houver.
- **RN-007 — Retomada da lista:** Ao trocar de lista ou reordenar uma lista, o estudante mantém o item que estava pendente. Pode escolher voltar ao primeiro item da ordem atual.
- **RN-008 — Organização da lista:** O app distribui Humanas e Exatas para evitar, quando possível, longas sequências da mesma categoria, considerando também a passagem do último item para o primeiro. Dentro de cada categoria, a sugestão mantém a ordem de cadastro das disciplinas. Quando houver apenas uma disciplina de uma categoria, o app pode posicioná-la no meio da lista sugerida. A ordem confirmada pelo estudante determina a próxima disciplina.
- **Critério de aceite da ordenação:** Com sete disciplinas de Humanas e três de Exatas, os três trechos de Humanas no ciclo têm tamanhos 2, 2 e 3.
- **RN-014 — Sugestão de tipo:** Ao iniciar uma sessão vinculada, o app sugere o tipo oposto ao da última sessão concluída da disciplina pela ordem de registro, incluindo estudos fora da vez. O estudante pode manter a sugestão ou escolher outro tipo. Na primeira sessão da disciplina, ele escolhe o tipo.
- **RN-017 — Reutilização entre listas:** O estudante pode incluir uma disciplina já cadastrada em qualquer lista. As listas compartilham a disciplina, seus tópicos reutilizáveis e o histórico que fundamenta a sugestão de tipo. A rotação é controlada por lista.
- **Critério de aceite da sugestão e do compartilhamento:** Se a última sessão cadastrada de Matemática foi prática em outra lista, a próxima sessão planejada de Matemática sugere teoria. O estudante pode trocar para prática e reutilizar um tópico da outra lista.
- **Requisito de orientação:** O tutorial obrigatório configura a primeira lista e orienta o estudante a iniciar e encerrar uma sessão no fluxo normal e a encontrá-la no histórico com suas notas.
- **Critério de aceite da rotação:** Dada uma lista na ordem Redes, Português e Matemática, ao concluir Redes o app indica Português. Estudar Matemática fora da vez registra a sessão vinculada e mantém Português como próxima. Uma avulsa também mantém Português. Concluir Português e depois Matemática na vez volta a indicar Redes.
- **RN-012 — Remoção da disciplina pendente:** Se a próxima disciplina for removida, o app percorre a sequência anterior a partir do item removido e indica a primeira disciplina que ainda estiver na lista, voltando ao início quando necessário. Se a lista ficar vazia, fica sem sessão planejada.

### FL-004 — Continuar uma sessão em vários intervalos (evolução)

- **Primeira versão.** O estudante recupera a sessão aberta e corrige o único intervalo. Se estudou Alemão por cinco minutos e voltou dois dias depois só para encerrar, registra os cinco minutos de estudo.
- **RN-009 — Efeito na rotação:** Continuar ou estender uma sessão anterior mantém a sugestão atual da lista.
- **RN-010 — Continuar ou criar uma sessão:** Continuar acrescenta um novo intervalo de estudo ao mesmo registro. Criar uma sessão gera um registro separado e permite escolher outro tipo, como fazer teoria após uma sessão prática.
- **Proposta para a evolução.** Exibir a primeira abertura e o último encerramento e somar apenas os intervalos estudados. Dois intervalos de 5 e 20 minutos, em dias diferentes, totalizam 25 minutos.

### FL-005 — Consultar e preservar informações

- **RQ-001 — Uso offline:** Sem conexão, o estudante pode consultar listas, histórico e notas disponíveis no aparelho e iniciar, encerrar e editar sessões.
- **RQ-002 — Backup e sincronização:** No pós-MVP, uma conta permite fazer backup e sincronizar os dados entre aparelhos com conexão à internet.
- **Lista ativa e vínculo da conta:** Aparelhos vinculados à mesma conta seguem a lista ativa da conta quando sincronizam. Sem conta, o aparelho usa sua lista ativa local. Antes de confirmar o vínculo, o app explica que os dados locais serão preservados e informa o que será enviado. Ao vincular um aparelho a uma conta que já tem listas, o app mantém as listas da conta, importa as listas do aparelho com o sufixo ` - local` e ativa a lista da conta. Disciplinas de mesmo nome continuam com seus vínculos de origem, e as sessões e notas permanecem associadas aos registros correspondentes.
- **Aceite do vínculo:** Com três listas na conta e duas criadas em um celular sem conta, mostrar o aviso antes do vínculo. Após a confirmação e a primeira sincronização, conferir cinco listas, as duas importadas com ` - local`, os registros associados preservados e a lista da conta ativa no celular.
- **Conta sem listas e colisão de nomes:** Na primeira vinculação a uma conta sem listas, manter os nomes e a lista ativa do aparelho. Em caso de colisão depois de acrescentar o sufixo, numerar as importadas (` - local 2`, ` - local 3`).
- **Aparelho vinculado offline e sessão em andamento:** Sem internet, manter disponível a última lista ativa conhecida no aparelho e voltar a seguir a seleção da conta na próxima sincronização. Se uma sessão estiver em andamento, aplicar a troca depois de encerrá-la, conforme RN-016.
- **RQ-003 — Restauração:** No pós-MVP, ao trocar ou perder o aparelho, o estudante pode restaurar listas, histórico e notas a partir de um backup, com conexão à internet.
- **Conflito de sincronização:** Se dois aparelhos alterarem offline a mesma sessão, o estudante pode revisar as duas versões e corrigir o registro ou escolher qual versão prevalece.
- **Restauração com registros existentes:** A restauração preserva os itens já existentes no aparelho e recupera os itens ausentes do backup.
- **Critério de aceite offline:** Com uma lista disponível no aparelho e sem internet, o estudante consegue iniciar uma sessão, encerrá-la com notas, corrigir seus horários e consultar o registro no histórico. No pós-MVP, com conta e conexão, o registro pode ser sincronizado com outro aparelho.
- **Critério de aceite da restauração:** Dado um backup com listas, sessões e notas, o estudante consegue restaurar essas informações em outro aparelho conectado à internet.

- **RQ-004 — Preservação em atualizações:** Atualizar a ferramenta preserva listas, rotação, sessões, notas e rascunhos. No pós-MVP, vincular uma conta preserva os dados locais e permite sincronizar os registros existentes.

## 4. Revisão e aprovação

- **Aprovação da revisão 0.19.** Asher aprovou em 06/12/2026, na conversa do projeto, a regra da lista ativa compartilhada, a importação no vínculo e a conduta para conta sem listas, nomes em colisão e aparelhos offline ou com sessão aberta. Esta revisão fundamenta a atualização do RF-008 no [PRD](PRD.md).

- **Aprovação da revisão 0.18.** Após a revisão final, Asher confirmou que o estudo antecipado mantém os vínculos com a lista e a disciplina. O registro entra no histórico da disciplina e preserva a vez pendente.

- **Revisão 0.18.** Registra as decisões de Asher sobre o tutorial inicial, a lista ativa para avulsas e a preservação do item pendente ao estudar outra disciplina da lista.

- **Revisão 0.17.** Simplifica os filtros do histórico e adia a ordenação selecionável. A revisão consolidada aguarda validação.

- **Histórico.** As versões 0.1 a 0.13 consolidaram a entrevista sobre listas, sessões, histórico e disponibilidade dos dados. A revisão da 0.13 trouxe ajustes incorporados na 0.14, incluindo glossário e filtro futuro. A 0.15 confirmou a sugestão de tipo pela ordem de cadastro e o compartilhamento de disciplinas.
- **Aprovação:** Asher aprovou a versão 0.15 em 01/12/2026, na conversa do projeto, como base para o PRD.
- **Aprovação da revisão 0.16:** Asher confirmou em 02/12/2026 o MVP local, o adiamento das funções remotas e a preservação dos registros nas atualizações.
