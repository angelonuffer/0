import { bloco, teste } from "./comum.js"

export default [
  ...teste({ entrada: '"a" == "a"', valor: 1, js: "1" }),
  ...teste({ entrada: '"a" == "b"', valor: 0 }),
  ...teste({ entrada: '"a" != "b"', valor: 1, js: "1" }),
  ...teste({ entrada: '"a" != "a"', valor: 0 }),
  ...teste({
    entrada: '"a" === "a"',
    símbolos: [{ texto: '"a"' }, { operador: "===" }, { texto: '"a"' }],
    árvore: { operação: { operador: "===", esquerda: { texto: '"a"' }, direita: { texto: '"a"' } } },
    valor: 1,
    js: "1",
  }),
  ...teste({ entrada: '"a" === "b"', valor: 0 }),
  ...teste({
    entrada: '"a" !== "b"',
    símbolos: [{ texto: '"a"' }, { operador: "!==" }, { texto: '"b"' }],
    valor: 1,
    js: "1",
  }),
  ...teste({ entrada: '"a" !== "a"', valor: 0 }),
  ...teste({ entrada: '"2" == 2', valor: 1 }),
  ...teste({ entrada: '"2" === 2', valor: 0 }),
  ...teste({ entrada: '"a" < "b"', valor: 1 }),
  ...teste({ entrada: '1 + 1 === 2 && "a" !== "b"', valor: 1 }),
  ...teste({ entrada: '"abc" (1 === 1):3', valor: "bc" }),
  ...teste({
    entrada: '"a" === x',
    valor: { operação: { operador: "===", esquerda: "a", direita: { identificador: "x" } } },
    js: '("a"===x?1:0)',
  }),
  ...teste({
    entrada: 'x != "a"',
    valor: { operação: { operador: "!=", esquerda: { identificador: "x" }, direita: "a" } },
    js: '(x!="a"?1:0)',
  }),
  ...teste({
    entrada: bloco(`
      2 > 8
    `),
    símbolos: [
      { número: '2' },
      { operador: '>' },
      { número: '8' },
    ],
    árvore: {
      operação: {
        operador: ">",
        esquerda: { número: "2" },
        direita: { número: "8" },
      },
    },
    valor: 0,
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      8 > 2
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      8 > 8
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      2 < 8
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      8 < 2
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      8 < 8
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      2 == 8
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      8 == 2
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      8 == 8
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      2 != 8
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      8 != 2
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      8 != 8
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      2 >= 8
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      8 >= 2
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      8 >= 8
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      2 <= 8
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      8 <= 2
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      8 <= 8
    `),
    js: "1",
  }),
]
