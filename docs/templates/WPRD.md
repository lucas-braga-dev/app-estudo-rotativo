# Work Planning Record Decision (WPRD)

Use este documento para definir o escopo do MVP, ordenar os incrementos e planejar a criação e o uso de *skills* ou rotinas reutilizáveis durante o desenvolvimento.

## 1. Definição do MVP

**O que fazer:** selecionar, com base no BRD, no PRD e no VARD aprovados, o conjunto mínimo de funcionalidades e características necessário para testar a proposta do produto. Se o recorte exigir mudanças em definições aprovadas, encaminhe os documentos afetados para revisão e nova aprovação.

**O que contemplar:** documentos aprovados, escopo, aceitação do software, avaliação das hipóteses, condições técnicas para avançar à evolução e itens adiados.

- **documentos de referência:** [links e versões aprovadas do BRD, do PRD e do VARD];
- **escopo do MVP:** [funcionalidades, características e jornadas essenciais];
- **critérios de aceitação do software:** [condições verificáveis para o produto integrado e evidências de conformidade];
- **hipóteses e método de avaliação:** [para cada hipótese, público, método de coleta, evidências esperadas e critérios para concluir se foi sustentada, refutada ou ficou inconclusiva];
- **condições técnicas para evolução:** [condições de continuidade da base de software, verificações aplicáveis e evidências esperadas];
- **itens adiados:** [o que poderá ser retomado em ciclos posteriores].

## 2. Plano de desenvolvimento

**O que fazer:** dividir o escopo em incrementos verificáveis e estabelecer a ordem de implementação.

**O que contemplar:** objetivos, entregas, requisitos, prioridades, dependências e verificações de cada incremento.

Repita os campos a seguir para cada incremento, na ordem planejada.

- **incremento:** [identificador, objetivo, prioridade e posição na sequência];
- **dependências:** [incrementos, decisões, recursos ou condições necessários para iniciar];
- **entregas e requisitos:** [o que será entregue e quais requisitos e jornadas serão atendidos];
- **verificação:** [critérios de aceitação, forma de verificar e evidências esperadas];
- **rotinas aplicáveis:** [identificadores das *skills* ou rotinas da seção 3].

## 3. Fluxo de trabalho e uso de *skills*

**O que fazer:** planejar quais *skills* ou rotinas serão criadas, como verificar se estão prontas para uso e quando executá-las em cada incremento.

**O que contemplar:** organização do repositório, identificação e remoção de arquivos temporários ou obsoletos após verificar seu uso e suas dependências, revisão defensiva de segurança, qualidade do código e avaliação de oportunidades de refatoração.

Repita os campos a seguir para cada *skill* ou rotina prevista.

- **identificação e finalidade:** [nome, identificador e tarefa que será apoiada];
- **criação e preparação:** [responsável, momento de criação ou adaptação, local das instruções e como validar a rotina antes do uso];
- **execução:** [quem executa, em quais incrementos, em que momento, quais são as entradas e quais ações são previstas];
- **evidências e achados:** [resultados a guardar, local do registro e encaminhamento de correções ou pendências].

Registre a sequência de execução para cada incremento ou conjunto de incrementos que compartilhe o mesmo fluxo.

- **antes da implementação:** [rotinas de preparação, requisitos de entrada e verificações do estado do repositório];
- **durante a implementação:** [verificações de segurança e qualidade aplicáveis e tratamento dos achados];
- **no encerramento:** [limpeza após verificar uso e dependências, validação da entrega e registro dos resultados];
- **quando houver oportunidade de refatoração:** [decisão de executar ou adiar, justificativa e verificações para confirmar a preservação do comportamento esperado].

## 4. Revisão e aprovação

**O que fazer:** revisar o escopo, a sequência dos incrementos e o fluxo de trabalho e submeter o WPRD à aprovação humana.

**O que contemplar:** coerência com o BRD, o PRD e o VARD, cobertura dos critérios de aceitação, disponibilidade das rotinas no momento previsto e registro de ajustes e pendências.

- **verificação e ajustes:** [registre divergências, correções e pendências];
- **aprovação:** [versão, data, responsável e decisão].
