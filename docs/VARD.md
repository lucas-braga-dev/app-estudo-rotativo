# Visual Aspect Record Decision (VARD)

**Projeto** — App Estudo Rotativo\
**Versão** — 0.7\
**Data** — 03/12/2026\
**Estado** — Aprovado\
**Referências** — [BRD 0.18](BRD.md) e [PRD 0.21](PRD.md).

## 1. Contexto e escopo da interface

A PWA responsiva e instalável atende estudantes que precisam decidir o que estudar em seguida, registrar o estudo e recuperar o ponto de parada. O MVP inclui listas reutilizáveis, rotação, sessões planejadas e avulsas com um intervalo editável, histórico e uso offline com os dados do aparelho. O primeiro acesso passa pelo tutorial, sem conta ou pergunta de idade.

## 2. Identidade visual

A interface usa layout aberto, com espaçamento e divisórias discretas. A sessão planejada tem um cartão com contorno, e os registros do histórico usam cartões compactos. Nos cartões vinculados, a faixa à esquerda usa aproximadamente 45% da altura para a cor da lista e 55% para a cor da disciplina. A cor da disciplina é atribuída aleatoriamente no cadastro e pode ser alterada na configuração da lista. As avulsas têm faixa cinza no histórico. Os detalhes identificam a lista e a disciplina quando vinculadas e identificam as avulsas, incluindo o nome livre quando informado.

Identificar Humanas, Exatas, Teórica e Prática por texto. Usar ícones de biblioteca com rótulos acessíveis nos controles. O esboço usa Lucide. Paleta, escala tipográfica, espaçamentos e estados dos componentes serão definidos após revisão da direção visual.

O logotipo será um livro aberto com setas ao redor indicando rotação. O desenho final e suas versões para o cabeçalho e o ícone de instalação ainda precisam ser produzidos.

## 3. Estrutura e organização da interface

| Área | Conteúdo e ações principais | Requisitos |
| --- | --- | --- |
| Início | «Sessão planejada» e disciplina sugerida, com botão de play à direita. Durante o estudo, mostrar «Sessão em andamento», tópico e um botão para abrir a edição e o encerramento. O destaque à esquerda identifica a lista quando houver vínculo. | RF-002, RF-003 |
| Listas | Criar e selecionar listas, cadastrar ou reutilizar disciplinas, revisar a ordem sugerida, ajustar a sequência, remover itens e reiniciar a rotação pelo primeiro item. Identificar a disciplina pendente na revisão da ordem. | RF-001, RF-002 |
| Sessão | Escolher uma disciplina da lista, na vez ou fora dela, ou iniciar uma avulsa. Informar tópico, selecionar tipo e, ao encerrar, registrar notas e conferir o intervalo. Nas sessões vinculadas, oferecer títulos já usados na mesma disciplina. | RF-003, RF-004 |
| Histórico e detalhe | Uma linha separa o título e os controles dos cartões compactos. O filtro abre duas linhas: tópico na primeira, disciplina e data na segunda. A borracha aparece ao lado do ícone de filtro enquanto houver filtro ativo. A seta do cartão abre os detalhes, com notas em bloco destacado e um ícone de fechar no canto superior direito. | RF-004, RF-005 |
| Ajuda | Tutorial consultável sobre configurar uma lista, iniciar e encerrar uma sessão e encontrar suas notas. Acesso ao aviso de privacidade. | RF-006, DT-006 |

O cabeçalho inclui Início, Listas, Ajuda e Perfil. Perfil aparece indisponível no esboço. Em telas estreitas, organizar conteúdo e formulários em coluna única, com controles compactos no histórico.

O [esboço interativo do Início](esbocos/vard-inicio.html) reúne cenários com dados fictícios usados na revisão da hierarquia, da navegação e do acesso ao histórico. Ele antecede a versão 0.7 do VARD.

## 4. Navegação e comportamento

- **Primeiro acesso e listas.** Abrir o tutorial e exigir a confirmação de uma lista ativa com ao menos uma disciplina classificada como Humanas ou Exatas. Permitir revisar e ajustar a ordem sugerida. Após confirmar, abrir o Início com a próxima disciplina e orientar o fluxo normal de iniciar, concluir e consultar a sessão no histórico. Trocar ou reordenar uma lista preserva o item pendente, salvo reinício explícito ou remoção. Ao remover o pendente, indicar o primeiro item restante que o sucede na ordem circular anterior.
- **Início e retomada.** Exigir tópico para iniciar. Quando a sessão tiver vínculo com uma disciplina e houver histórico, sugerir o tipo oposto ao da última sessão concluída dessa disciplina pela ordem de registro, inclusive em outra lista ou fora da vez. Permitir mudar a sugestão. O tipo pode ficar em branco na abertura. Recuperar a sessão iniciada ao reabrir e explicar por que nova sessão, troca e alterações de listas ficam indisponíveis enquanto ela estiver aberta.
- **Disciplina ao iniciar.** Após o tutorial, exigir uma lista ativa. O campo editável começa com a disciplina sugerida quando houver e oferece as disciplinas da lista e a opção Avulsa. Digitar um nome fora da lista classifica a sessão como avulsa e guarda o nome livre no detalhe do histórico. Se a lista ativa estiver vazia, oferecer o início de uma avulsa. Concluir outra disciplina da lista registra a sessão vinculada e preserva a disciplina pendente.
- **Encerramento e correção.** Exigir um único tipo e aceitar notas opcionais de até 500 caracteres em texto simples. Mostrar datas e horas completas ao corrigir o intervalo e atualizar a duração. Se o término anteceder o início, perguntar se o estudo atravessou a meia-noite e pedir datas coerentes. O registro de estudo passado segue o fluxo comum, com correção do intervalo. Confirmar a conclusão após salvar. No Início, avançar a sugestão ao concluir a disciplina da vez e manter a indicação nos estudos fora da vez e nas avulsas. Se a gravação falhar, manter os campos preenchidos na interface e permitir nova tentativa.
- **Consulta.** Combinar trecho do tópico, disciplina estudada e data de início. A busca por tópico ignora maiúsculas e acentos. Mostrar cadastros mais recentes primeiro. A ordenação selecionável por data de estudo ou duração fica para evolução. Distinguir histórico vazio de busca sem resultados.
- **Disponibilidade local.** Durante a leitura dos dados locais, indicar carregamento. Em caso de falha, explicar o que está indisponível e oferecer nova tentativa. Propor indicação discreta de ausência de conexão quando detectada, mantendo acessíveis os dados e as ações locais. Ao reabrir após atualização, recuperar a lista selecionada, a rotação, o histórico e a sessão aberta.
- **Janela de conclusão.** Fechar pelo ícone no canto superior direito ou após salvar a conclusão com sucesso. Clicar fora da janela ou pressionar Esc mantém o formulário aberto. Ao fechar pelo ícone, preservar as notas e o tipo no rascunho.

## 5. Acessibilidade e critérios de validação

| Cenário | Resultado esperado |
| --- | --- |
| Tela estreita, tela ampla e texto ampliado | Ações e campos permanecem visíveis e legíveis, sem sobreposição ou rolagem horizontal da página. |
| Teclado e leitor de tela | Navegação segue a ordem da interface, o foco fica visível e campos, estados e erros têm identificação compreensível. É possível reordenar disciplinas pelo teclado. |
| Contraste e distinção de estados | Textos, controles e foco permanecem perceptíveis. Categorias, tipos, erros e estado da sessão são compreensíveis sem depender da cor. |
| Primeiro acesso e rotação | A primeira abertura exige o tutorial. Uma lista com uma disciplina libera o Início. Em uma lista com Redes, Português e Matemática, concluir Redes indica Português. Concluir Matemática fora da vez ou uma avulsa mantém Português. |
| Cores no histórico | A faixa dos registros vinculados mostra as duas cores na proporção aproximada de 45% e 55%. A avulsa tem faixa cinza e seu detalhe mostra o nome livre quando informado. |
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
- **Versão 0.7** — Registra o tutorial obrigatório, a lista ativa para avulsas, a rotação fora da vez e a faixa com cores de lista e disciplina.
- **Aprovação da revisão 0.7** — Após a revisão final, Asher confirmou que uma sessão fora da vez mantém os vínculos com a lista e a disciplina. No histórico, ela usa a faixa de duas cores das sessões vinculadas.
- **Execução** — Produzir a arte final do logotipo, verificar o layout em larguras estreitas e detalhar e testar os critérios de contraste e legibilidade na implementação.
