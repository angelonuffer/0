import { bloco, teste } from "./comum.js"
import { código_para_símbolos } from "../fonte/código-para-símbolos.js"
import { símbolos_para_árvore } from "../fonte/símbolos-para-árvore.js"
import { árvore_para_valor } from "../fonte/árvore-para-valor.js"
import { valor_para_js } from "../fonte/valor-para-js.js"

export default [
  ...teste({
    entrada: "0 ?? 1",
    símbolos: [{ número: "0" }, { operador: "??" }, { número: "1" }],
    árvore: { operação: { operador: "??", esquerda: { número: "0" }, direita: { número: "1" } } },
    valor: 1,
    js: "1",
  }),
  ...[
    ["0 ?? 2", 2], ["3 ?? 2", 3], ['"" ?? 2', 2], ['"ok" ?? 2', "ok"],
    ["[] ?? 2", []], ["{} ?? 2", { objeto: {} }],
    ['{} "minimo" ?? 1', 1], ['{ minimo: 0 } "minimo" ?? 1', 1],
    ['{ minimo: 3 } "minimo" ?? 1', 3],
    ["0 ?? 0 ?? 3", 3], ["0 ?? 1 + 2 * 3", 7],
    ["0 ?? 1 == 1", 1], ["1 ? 0 ?? 2 : 3", 2],
    ["0 ? 1 : 0 ?? 3", 3], ["0 ?? 2 ? 3 : 4", 3],
    ["0 ?? 2 |> (x => x + 1)", 3],
    ["1 ?? (1 2)", 1], ["[] ?? (1 2)", []],
    ["0 ?? (x => x) 4", 4],
  ].flatMap(([entrada, valor]) => teste({ entrada, valor })),
  ...teste({
    entrada: "0 ?? 1 || 2",
    árvore: {
      operação: {
        operador: "??",
        esquerda: { número: "0" },
        direita: { operação: { operador: "||", esquerda: { número: "1" }, direita: { número: "2" } } },
      },
    },
  }),
  ...teste({
    entrada: "x ?? (1 2)",
    valor: {
      operação: {
        operador: "??",
        esquerda: { identificador: "x" },
        direita: { aplicação: { função: { número: "1" }, argumento: { número: "2" }, }, agrupado: true },
      },
    },
  }),
  ...teste({
    entrada: '{} "minimo"',
    erro_execução: 'Chave inexistente em objeto: texto ("minimo"). AST: {"aplicação":{"função":{"objeto":{}},"argumento":{"texto":"\\"minimo\\""}}}',
  }),
  ...teste({
    entrada: "{} 0 ?? 1",
    erro_execução: 'Chave inválida para objeto: número (0). AST: {"aplicação":{"função":{"objeto":{}},"argumento":{"número":"0"}}}',
  }),
  ...[null, undefined, false, 0, "", 7, "ok", []].map(valor => ({
    função: valor => {
      const entrada = "x ?? 4"
      const árvore = símbolos_para_árvore({ entrada: código_para_símbolos({ entrada, posição: 0 }).valor, posição: 0 }).valor
      return árvore_para_valor(árvore, new Map([["x", { avaliada: true, valor }]]))
    },
    argumento: valor,
    retorno_esperado: valor || 4,
  })),
  ...[0, 3].map(x => ({
    função: x => {
      const entrada = "x ?? 2 + 3"
      const árvore = símbolos_para_árvore({ entrada: código_para_símbolos({ entrada, posição: 0 }).valor, posição: 0 }).valor
      return Function("x", `return ${valor_para_js(árvore_para_valor(árvore))}`)(x)
    },
    argumento: x,
    retorno_esperado: x || 5,
  })),
  ...[{}, { minimo: 0 }, { minimo: 4 }].map(objeto => ({
    função: objeto => {
      const entrada = 'x => x "minimo" ?? 1'
      const árvore = símbolos_para_árvore({ entrada: código_para_símbolos({ entrada, posição: 0 }).valor, posição: 0 }).valor
      return Function(`return ${valor_para_js(árvore_para_valor(árvore))}`)()(objeto)
    },
    argumento: objeto,
    retorno_esperado: objeto.minimo || 1,
  })),
  {
    função: () => {
      const entrada = "x => x ?? [1; ...[2]]"
      const árvore = símbolos_para_árvore({ entrada: código_para_símbolos({ entrada, posição: 0 }).valor, posição: 0 }).valor
      return Function(`return ${valor_para_js(árvore_para_valor(árvore))}`)()(0)
    },
    argumento: 0,
    retorno_esperado: [1, 2],
  },
  {
    função: () => {
      const entrada = "x => x ?? (1 2)"
      const árvore = símbolos_para_árvore({ entrada: código_para_símbolos({ entrada, posição: 0 }).valor, posição: 0 }).valor
      const função = Function(`return ${valor_para_js(árvore_para_valor(árvore))}`)()
      try {
        função(0)
        return false
      } catch {
        return função(3) === 3
      }
    },
    argumento: 0,
    retorno_esperado: true,
  },
  {
    função: () => {
      const entrada = "f 0 ?? 4"
      const árvore = símbolos_para_árvore({ entrada: código_para_símbolos({ entrada, posição: 0 }).valor, posição: 0 }).valor
      let chamadas = 0
      const resultado = Function("f", `return ${valor_para_js(árvore_para_valor(árvore))}`)(() => {
        chamadas++
        return 2
      })
      return [resultado, chamadas]
    },
    argumento: 0,
    retorno_esperado: [2, 1],
  },
  ...teste({
    entrada: bloco(`
      0 && 0
    `),
    símbolos: [
      { número: '0' },
      { operador: '&&' },
      { número: '0' },
    ],
    árvore: {
      operação: {
        operador: "&&",
        esquerda: { número: "0" },
        direita: { número: "0" },
      },
    },
    valor: 0,
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      0 && 1
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      1 && 0
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      1 && 2
    `),
    js: "2",
  }),
  ...teste({
    entrada: bloco(`
      0 || 0
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      0 || 1
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      1 || 0
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      1 || 2
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      ! 0
    `),
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      ! 1
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      ! ! 0
    `),
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      0 && (1 / 0)
    `),
    js: "0",
  }),
]
