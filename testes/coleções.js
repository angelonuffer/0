import assert from "node:assert/strict"
import { bloco, teste } from "./comum.js"
import { avaliar } from "../fonte/módulo.js"
import { aplicar_função } from "../fonte/árvore-para-valor.js"
import { valor_para_js } from "../fonte/valor-para-js.js"

export default [
  ...teste({
    entrada: bloco(`
      $ original = { a: 1 ; b: 2 }
      $ atualizado = { ...original ; a: 3 }
      $ removido = { ...atualizado ; -"b" }
      [ original ; atualizado ; removido ; { ...original ; -"ausente" } ]
    `),
    valor: [
      { objeto: { a: 1, b: 2 } },
      { objeto: { a: 3, b: 2 } },
      { objeto: { a: 3 } },
      { objeto: { a: 1, b: 2 } },
    ],
  }),
  ...teste({
    entrada: '{ ...{ a: 1 ; b: 2 } ; ...{ a: 3 ; c: 4 } }',
    valor: { objeto: { a: 3, b: 2, c: 4 } },
    js: '({"a":3,"b":2,"c":4})',
  }),
  ...teste({ entrada: '{} "x" ?? 9', valor: 9, js: "9" }),
  ...teste({ entrada: '{ x: 2 } "x" ?? 9', valor: 2, js: "2" }),
  ...teste({ entrada: '{} "__proto__" ?? 9', valor: 9, js: "9" }),
  ...teste({
    entrada: bloco(`
      $ original = [ 1 ; 2 ]
      $ dobrados = [ ...original ; 3 ] |> @% (x => x * 2)
      [ original ; dobrados ]
    `),
    valor: [[1, 2], [2, 4, 6]],
    js: "[[1,2],[2,4,6]]",
  }),
  ...teste({
    entrada: '@% (pessoa => { ...pessoa ; ativo: 1 }) [{nome: "A"}; {nome: "B"}]',
    valor: [{ objeto: { nome: "A", ativo: 1 } }, { objeto: { nome: "B", ativo: 1 } }],
  }),
  ...teste({
    entrada: bloco(`
      $ somar = x => y => x + y
      @% (somar 2) [ 3 ; 4 ]
    `),
    valor: [5, 6],
    js: "[5,6]",
  }),
  ...teste({
    entrada: '@- 1 {}',
    erro: bloco(`
      testar.js
      1: @- 1 {}
          ^ 2
      Erro de sintaxe. Esperava:
        "%"
    `),
  }),
  ...teste({
    entrada: '@% 1 [2]',
    erro_execução: "Operação @% espera função: número (1)",
  }),
  {
    função: () => {
      const casos = [
        ['o => { ...o ; -"x" }', { objeto: { x: 1, y: 2 } }, { x: 1, y: 2 }, { y: 2 }],
        ['o => { ...o ; x: 3 }', { objeto: { x: 1 } }, { x: 1 }, { x: 3 }],
        ['xs => @% (x => x * 2) [ ...xs ; 3 ]', [1, 2], [1, 2], [2, 4, 6]],
        ['$ somar = x => y => x + y\nxs => @% (somar 2) xs', [3, 4], [3, 4], [5, 6]],
      ]
      for (const [código, argumento, argumento_js, esperado] of casos) {
        const função = avaliar(código)
        const interpretado = aplicar_função(função, argumento)
        const javascript = Function(`return (${valor_para_js(função)})`)()
        const entrada_antes = structuredClone(argumento_js)
        assert.deepStrictEqual(javascript(argumento_js), esperado)
        assert.deepStrictEqual(argumento_js, entrada_antes)
        const converter_objeto = valor => Array.isArray(valor)
          ? valor.map(converter_objeto)
          : valor?.objeto !== undefined
            ? Object.fromEntries(Object.entries(valor.objeto).map(([chave, item]) => [chave, converter_objeto(item)]))
            : valor
        assert.deepStrictEqual(converter_objeto(interpretado), esperado)
      }
      return true
    },
    argumento: undefined,
    retorno_esperado: true,
  },
]
