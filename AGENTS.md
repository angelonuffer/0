# Orientações para combinadores e gramática

## Combinadores

- Mantenha a quantidade de combinadores primitivos pequena. Prefira implementar comportamentos novos como combinadores derivados a partir dos primitivos existentes.
- Implementações primitivas devem ser simples e diretas. Não acumulem análise sintática, mapeamento de árvore ou regras de linguagem em um primitivo.
- Apenas combinadores primitivos podem manipular diretamente o estado do analisador: a entrada e a posição. Combinadores derivados recebem os resultados dos primitivos e não devem alterar esses campos diretamente.
- Os combinadores primitivos não fazem backtracking. Eles podem observar ou consumir entrada linearmente e podem retornar sucesso ou falha, mas não devem restaurar posições nem tentar caminhos alternativos.
- Evite adicionar um novo primitivo quando `posição`, `observar`, `item`, `sucesso`, `falha`, `então` ou `senão` já forem suficientes em composição.

## Gramática

- Todas as regras da gramática devem ser escritas para serem reconhecidas sem backtracking.
- Não use alternativas de gramática que mudem de significado ou voltem uma tentativa anterior para reanalisar a entrada.
- Faça a escolha da próxima regra antes do consumo sempre que ela puder ser determinada pelo próximo token. Use `observar`/predicados ou outros mecanismos determinísticos.
- Cada repetição deve ter uma condição de parada determinística e deve avançar a posição ou retornar sem consumo.
- Se uma mesma entrada puder iniciar mais de uma regra, diferencie a escolha por lookahead explícito ou designe uma única forma determinística para a regra.
- Atualizações da gramática devem preservar os terminadores, separadores, precedências e comportamentos de linha já definidos em `GRAMÁTICA.md`.
- Use os combinadores existentes em `fonte/dialeto.js`; não introduza estado global ou regras específicas da linguagem dentro do núcleo dos combinadores.
