import { item, mapear } from "../fonte/dialeto.js"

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
  {
    função: mapear(
      item,
      valor => valor.toUpperCase()
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "A", posição: 1 },
  },
  {
    função: mapear(
      item,
      valor => valor.length
    ),
    argumento: { entrada: ["abc"], posição: 0 },
    retorno_esperado: { valor: 3, posição: 1 },
  },
  {
    função: mapear(
      item,
      () => "não transformado"
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { erro: "item", posição: 0 },
  },
  {
    função: mapear(
      ({ posição }) => ({ erro: "falha", posição: posição + 2 }),
      () => "não transformado"
    ),
    argumento: { entrada: [], posição: 3 },
    retorno_esperado: { erro: "falha", posição: 5 },
  },
]
