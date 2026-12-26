import { esquerda, item, mapear, sequência } from "../fonte/dialeto.js"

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
  {
    função: sequência(),
    argumento: { entrada: ["a"], posição: 1 },
    retorno_esperado: { valor: [], posição: 1 },
  },
  {
    função: () => {
      const analisador = sequência()
      analisador({ entrada: [], posição: 0 }).valor.push("alterado")
      return analisador({ entrada: [], posição: 0 })
    },
    retorno_esperado: { valor: [], posição: 0 },
  },
  {
    função: sequência(item, item, item),
    argumento: { entrada: ["ignorado", "a", "b", "c"], posição: 1 },
    retorno_esperado: { valor: ["a", "b", "c"], posição: 4 },
  },
  {
    função: sequência(
      ({ posição }) => ({ erro: "primeira falha", posição: posição + 2 }),
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: ["a"], posição: 1 },
    retorno_esperado: { erro: "primeira falha", posição: 3 },
  },
  {
    função: sequência(
      item,
      ({ posição }) => ({ erro: "falha posterior", posição: posição + 2 }),
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "falha posterior", posição: 3 },
  },
  {
    função: esquerda(item, item),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: "a", posição: 2 },
  },
  {
    função: esquerda(
      ({ posição }) => ({ erro: "falha esquerda", posição: posição + 2 }),
      item
    ),
    argumento: { entrada: ["a"], posição: 3 },
    retorno_esperado: { erro: "falha esquerda", posição: 5 },
  },
  {
    função: esquerda(
      item,
      ({ posição }) => ({ erro: "falha direita", posição: posição + 2 })
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "falha direita", posição: 3 },
  },
]
