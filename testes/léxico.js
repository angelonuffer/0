import { bloco, teste } from "./comum.js"

export default [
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
