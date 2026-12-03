# Visual Aspect Record Decision (VARD)

**Projeto** — App Estudo Rotativo\
**Versão** — 0.6\
**Data** — 03/12/2026\
**Estado** — Base visual e de validação aprovada\
**Referências** — [BRD 0.17](BRD.md) e [PRD 0.20](PRD.md).

## 1. Contexto e escopo da interface

A PWA responsiva e instalável atende estudantes que precisam decidir o que estudar em seguida, registrar o estudo e recuperar o ponto de parada. O MVP inclui listas reutilizáveis, rotação, sessões planejadas e avulsas com um intervalo editável, histórico, tutorial e uso offline com os dados do aparelho. O acesso é direto, sem conta ou pergunta de idade.

## 2. Identidade visual

A interface usa layout aberto, com espaçamento e divisórias discretas. A sessão planejada tem um cartão com contorno, e os registros do histórico usam cartões compactos. Uma faixa à esquerda usa a cor exclusiva da lista nos cartões vinculados. O nome da lista fica disponível para tecnologia assistiva no bloco da sessão e aparece nos detalhes do registro.

Identificar Humanas, Exatas, Teórica e Prática por texto. Usar ícones de biblioteca com rótulos acessíveis nos controles. O esboço usa Lucide. Paleta, escala tipográfica, espaçamentos e estados dos componentes serão definidos após revisão da direção visual.

O logotipo será um livro aberto com setas ao redor indicando rotação. O desenho final e suas versões para o cabeçalho e o ícone de instalação ainda precisam ser produzidos.

## 3. Estrutura e organização da interface

| Área | Conteúdo e ações principais | Requisitos |
| --- | --- | --- |
| Início | «Sessão planejada» e disciplina sugerida, com botão de play à direita. Durante o estudo, mostrar «Sessão em andamento», tópico e um botão para abrir a edição e o encerramento. O destaque à esquerda identifica a lista quando houver vínculo. | RF-002, RF-003 |
| Listas | Criar e selecionar listas, cadastrar ou reutilizar disciplinas, revisar a ordem sugerida, ajustar a sequência, remover itens e reiniciar a rotação pelo primeiro item. Identificar a disciplina pendente na revisão da ordem. | RF-001, RF-002 |
| Sessão | Escolher planejada ou avulsa, informar tópico, selecionar tipo e, ao encerrar, registrar notas e conferir o intervalo. Nas planejadas, oferecer títulos já usados na mesma disciplina. | RF-003, RF-004 |
| Histórico e detalhe | Uma linha separa o título e os controles dos cartões compactos. O filtro abre duas linhas: tópico na primeira, disciplina e data na segunda. A borracha aparece ao lado do ícone de filtro enquanto houver filtro ativo. A seta do cartão abre os detalhes, com notas em bloco destacado e um ícone de fechar no canto superior direito. | RF-004, RF-005 |
| Ajuda | Tutorial consultável sobre configurar uma lista, iniciar e encerrar uma sessão e encontrar suas notas. Acesso ao aviso de privacidade. | RF-006, DT-006 |

O cabeçalho inclui Início, Listas, Ajuda e Perfil. Perfil aparece indisponível no esboço. Em telas estreitas, organizar conteúdo e formulários em coluna única, com controles compactos no histórico.

O [esboço interativo do Início](vard-inicio.html) reúne os três cenários com dados fictícios para revisão da hierarquia, da navegação e do acesso ao histórico.

## 4. Navegação e comportamento

- **Primeiro acesso e listas.** Mostrar «Configurar uma lista» como a única ação do bloco principal no primeiro acesso. A disponibilidade de sessão avulsa sem lista requer revisão de RN-004 e RF-003. Na criação, cadastrar ou reutilizar disciplinas identificadas como Humanas ou Exatas. Mostrar a ordem sugerida para revisão e permitir ajustes antes de confirmar. Depois da confirmação, indicar a primeira disciplina no Início. Trocar ou reordenar uma lista preserva o item pendente, salvo reinício explícito ou remoção. Ao remover o pendente, indicar o primeiro item restante que o sucede na ordem circular anterior.
- **Início e retomada.** No acesso comum, disponibilizar a opção planejada quando houver disciplina pendente e manter a avulsa disponível sem vínculo com lista ou disciplina. Exigir tópico para iniciar. Na planejada, quando houver histórico da disciplina, sugerir o tipo oposto ao da última sessão concluída pela ordem de registro, inclusive em outra lista, e permitir troca. O tipo pode ficar em branco na abertura. Recuperar a sessão iniciada ao reabrir e explicar por que nova sessão, troca e alterações de listas ficam indisponíveis enquanto ela estiver aberta.
- **Disciplina ao iniciar.** O campo editável começa com a disciplina sugerida e oferece as disciplinas da lista e a opção Avulsa. Digitar um nome fora da lista classifica a sessão como avulsa, sem vínculo com disciplina cadastrada. O esboço exibe esse nome livre no histórico. A persistência do nome livre e a regra de rotação ao escolher outra disciplina da lista precisam ser conciliadas com o BRD e o PRD. Para testar a interação, o esboço preserva a disciplina pendente ao concluir outra disciplina cadastrada.
- **Encerramento e correção.** Exigir um único tipo e aceitar notas opcionais de até 500 caracteres em texto simples. Mostrar datas e horas completas ao corrigir o intervalo e atualizar a duração. Se o término anteceder o início, perguntar se o estudo atravessou a meia-noite e pedir datas coerentes. O registro de estudo passado segue o fluxo comum, com correção do intervalo. Confirmar a conclusão após salvar e refletir o avanço da planejada no Início. Concluir a avulsa preserva a indicação anterior. Se a gravação falhar, manter os campos preenchidos na interface e permitir nova tentativa.
- **Consulta.** Combinar trecho do tópico, disciplina estudada e data de início. A busca por tópico ignora maiúsculas e acentos. Mostrar cadastros mais recentes primeiro. A ordenação selecionável por data de estudo ou duração fica para evolução. Distinguir histórico vazio de busca sem resultados.
- **Disponibilidade local.** Durante a leitura dos dados locais, indicar carregamento. Em caso de falha, explicar o que está indisponível e oferecer nova tentativa. Propor indicação discreta de ausência de conexão quando detectada, mantendo acessíveis os dados e as ações locais. Ao reabrir após atualização, recuperar a lista selecionada, a rotação, o histórico e a sessão aberta.
- **Janela de conclusão.** Fechar pelo ícone no canto superior direito ou após salvar a conclusão com sucesso. Clicar fora da janela ou pressionar Esc mantém o formulário aberto. Ao fechar pelo ícone, preservar as notas e o tipo no rascunho.

## 5. Acessibilidade e critérios de validação

| Cenário | Resultado esperado |
| --- | --- |
| Tela estreita, tela ampla e texto ampliado | Ações e campos permanecem visíveis e legíveis, sem sobreposição ou rolagem horizontal da página. |
| Teclado e leitor de tela | Navegação segue a ordem da interface, o foco fica visível e campos, estados e erros têm identificação compreensível. É possível reordenar disciplinas pelo teclado. |
| Contraste e distinção de estados | Textos, controles e foco permanecem perceptíveis. Categorias, tipos, erros e estado da sessão são compreensíveis sem depender da cor. |
| Primeiro acesso e rotação | «Configurar uma lista» é a única ação do bloco principal. Após configurar Redes, Português e Matemática, concluir Redes indica Português, concluir uma avulsa mantém Português e completar o ciclo volta a Redes. |
| Janela de conclusão | Clicar fora da janela ou pressionar Esc mantém as notas e o formulário aberto. Fechar pelo ícone e reabrir recupera o texto digitado no rascunho. |
| Reabertura e correção de horários | A sessão aberta é recuperada e os bloqueios são explicados. Uma sessão de 23h50 a 00h20 com datas coerentes mostra 30 minutos e aparece no filtro pela data de início. |
| Consulta a notas | O estudante encontra a sessão de Redes de Internet sobre Modelo OSI usando filtros combinados e abre o detalhe para ler o ponto de parada. |
| Offline e atualização | Depois da primeira abertura com conexão, o estudante consegue iniciar, concluir, corrigir e consultar sessões em modo avião. Após atualização, rascunho, listas, rotação, histórico e notas continuam disponíveis. |

## 6. Revisão e aprovação

- **Versão 0.1** — Rascunho inicial com estrutura e comportamento propostos a partir do BRD e do PRD.
- **Versão 0.2** — Incorpora a revisão do cabeçalho, do bloco de sessão, do histórico e da seleção de disciplina. O esboço usa dois destaques fictícios para demonstrar a identificação da lista.
- **Versão 0.3** — Mantém o contorno na sessão planejada, simplifica a identificação visual da lista à faixa de cor e transfere os detalhes do histórico para uma janela exibida ao abrir o cartão.
- **Versão 0.4** — Ajusta a ação de primeiro acesso, o fechamento das janelas e a apresentação das notas. A disponibilidade da sessão avulsa antes de criar uma lista segue para revisão dos requisitos.
- **Versão 0.5** — Simplifica os filtros e adia a ordenação selecionável do histórico.
- **Versão 0.6** — Registra a direção do logotipo e a aprovação da base visual e dos critérios de validação por Asher na conversa do projeto. Os cenários de aceite da PWA serão executados durante a implementação.
- **Verificações do esboço** — Verificados em JavaScript os três cenários do Início, o fluxo avulso, a recuperação do rascunho, a abertura dos detalhes e a combinação e limpeza dos filtros. A revisão visual no navegador permanece pendente.
- **Pendências** — Produzir a arte final do logotipo, revisar o layout em larguras estreitas e detalhar os critérios mensuráveis de contraste e legibilidade. Conciliar no BRD e no PRD a disponibilidade de avulsa no primeiro acesso, a persistência do nome livre e a regra de rotação fora da vez.
