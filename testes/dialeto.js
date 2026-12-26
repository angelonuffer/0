import { item } from "../fonte/dialeto.js"

export default [
  {
    função: item,
    argumento: { entrada: ["a", "b"], posição: 2 },
    retorno_esperado: { erro: "item", posição: 2 },
  },
  {
    função: item,
    argumento: { entrada: ["a", "b"], posição: 5 },
    retorno_esperado: { erro: "item", posição: 5 },
  },
  {
    função: item,
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "a", posição: 1 },
  },
]
