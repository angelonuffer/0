import { bloco, teste } from "./comum.js"

export default [
  ...teste({
    entrada: "@",
    erro_léxico: "Erro léxico na posição 0",
  }),
  ...teste({
    entrada: "1 @ 2",
    erro_léxico: "Erro léxico na posição 2",
  }),
  ...teste({
    entrada: bloco(`
      1
      @
      2
    `),
    erro_léxico: "Erro léxico na posição 2",
  }),
  ...teste({
    entrada: '"texto sem fechar',
    erro_léxico: "Erro léxico na posição 17",
  }),
  ...teste({
    entrada: "`texto sem fechar",
    erro_léxico: "Erro léxico na posição 17",
  }),
]
