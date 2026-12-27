import { bloco, teste } from "./comum.js"

export default [
  ...teste({
    entrada: "1 ? 10 : 20",
    símbolos: [
      { número: "1" },
      { operador: "?" },
      { número: "10" },
      { pontuação: ":" },
      { número: "20" },
    ],
    árvore: {
      ternário: {
        condição: { número: "1" },
        verdadeiro: { número: "10" },
        falso: { número: "20" },
      },
    },
    valor: 10,
    js: "10",
  }),
  ...teste({
    entrada: "0 ? 10 : 20",
    valor: 20,
    js: "20",
  }),
  ...teste({
    entrada: "1 ? 0 ? 10 : 20 : 30",
    valor: 20,
    js: "20",
  }),
  ...teste({
    entrada: "0 ? 10 : 0 ? 20 : 30",
    valor: 30,
  }),
  ...teste({
    entrada: "1 ? 10 : inexistente",
    valor: 10,
  }),
  ...teste({
    entrada: "0 ? inexistente : 20",
    valor: 20,
  }),
  ...teste({
    entrada: "1 ? 2 + 3 : 4 + 5",
    valor: 5,
  }),
  ...teste({
    entrada: '"texto" ? 10 : 20',
    valor: 10,
  }),
  ...teste({
    entrada: '"" ? 10 : 20',
    valor: 20,
  }),
  ...teste({
    entrada: "[1] ? 10 : 20",
    valor: 10,
  }),
  ...teste({
    entrada: "1 ? (x => x) 4 : 20",
    valor: 4,
  }),
]
