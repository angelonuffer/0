import { bloco, teste } from "./comum.js"
import { código_para_símbolos } from "../fonte/código-para-símbolos.js"

export default [
  ...["", " \n// comentário", "42", "42 \n/* comentário */"].map(entrada => ({
    função: entrada => JSON.stringify(código_para_símbolos(entrada).at(-1)),
    argumento: entrada,
    retorno_esperado: '{"tipo":"fim"}',
  })),
  ...teste({
    entrada: "1 +  \n",
    erro: bloco(`
      testar.js
      2: ${""}
         ^ 1
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
  ...teste({
    entrada: '"texto sem fechar',
    erro: bloco(`
      testar.js
      1: "texto sem fechar
                          ^ 18
      Erro léxico:
        Erro léxico na posição 17
    `),
  }),
  ...teste({
    entrada: "`texto sem fechar",
    erro: bloco(`
      testar.js
      1: \`texto sem fechar
                          ^ 18
      Erro léxico:
        Erro léxico na posição 17
    `),
  }),
  ...teste({
    entrada: "/* texto sem fechar",
    erro: bloco(`
      testar.js
      1: /* texto sem fechar
                            ^ 20
      Erro léxico:
        Erro léxico na posição 19
    `),
  }),
]
