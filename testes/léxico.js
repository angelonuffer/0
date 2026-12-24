import { bloco, teste } from "./comum.js"

export default [
  ...teste({
    entrada: '"texto sem fechar',
    erro_léxico: "Erro léxico na posição 17",
  }),
  ...teste({
    entrada: "`texto sem fechar",
    erro_léxico: "Erro léxico na posição 17",
  }),
  ...teste({
    entrada: "/* texto sem fechar",
    erro_léxico: "Erro léxico na posição 19",
  }),
]
