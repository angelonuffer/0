import { teste } from "./comum.js"

export default [
  ...teste({
    entrada: "2 + 3",
    valor: 5,
  }),
  ...teste({
    entrada: "(2 + 3) * 4",
    valor: 20,
  }),
  ...teste({
    entrada: "!0",
    valor: 1,
  }),
  ...teste({
    entrada: "#\"texto\"",
    valor: 5,
  }),
  ...teste({
    entrada: "1 || (2 + 3)",
    valor: 1,
  }),
  ...teste({
    entrada: "0 && (1 / 0)",
    valor: 0,
  }),
  ...teste({
    entrada: "[10 ; 20] 1",
    valor: 20,
  }),
  ...teste({
    entrada: "{ x: 42 } \"x\"",
    valor: 42,
  }),
  ...teste({
    entrada: "(x => x + 1) 4",
    valor: 5,
  }),
  ...teste({
    entrada: "#[10 ; 20 ; 30]",
    valor: 3,
  }),
  ...teste({
    entrada: "x + 1",
    valor: { operação: { operador: "+", esquerda: { identificador: "x" }, direita: 1 } },
  }),
]
