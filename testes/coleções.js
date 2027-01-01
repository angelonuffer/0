import assert from "node:assert/strict"
import { bloco, teste } from "./comum.js"
import { avaliar } from "../fonte/módulo.js"
import { aplicar_função } from "../fonte/árvore-para-valor.js"
import { valor_para_js } from "../fonte/valor-para-js.js"

export default [
  ...teste({
    entrada: bloco(`
      $ original = { a: 1 ; b: 2 }
      $ atualizado = @definir "a" 3 original
      $ removido = @remover "b" atualizado
      [ original ; atualizado ; removido ; @remover "ausente" original ]
    `),
    valor: [
      { objeto: { a: 1, b: 2 } },
      { objeto: { a: 3, b: 2 } },
      { objeto: { a: 3 } },
      { objeto: { a: 1, b: 2 } },
    ],
  }),
  ...teste({
    entrada: '@mesclar { ...{ a: 1 ; b: 2 } } { a: 3 ; c: 4 }',
    valor: { objeto: { a: 3, b: 2, c: 4 } },
    js: '({"a":3,"b":2,"c":4})',
  }),
  ...teste({ entrada: '@buscar "x" 9 { x: 0 }', valor: 0, js: "0" }),
  ...teste({ entrada: '@buscar "x" 9 {}', valor: 9, js: "9" }),
  ...teste({ entrada: '@buscar "__proto__" 9 {}', valor: 9, js: "9" }),
  ...teste({ entrada: '@buscar 2 9 [1; 2]', valor: 9, js: "9" }),
  ...teste({ entrada: '@buscar 1 9 [1; 2]', valor: 2, js: "2" }),
  ...teste({
    entrada: bloco(`
      $ original = [ 1 ; 2 ]
      $ dobrados = [ ...original ; 3 ] |> @mapear (x => x * 2)
      [ original ; dobrados ]
    `),
    valor: [[1, 2], [2, 4, 6]],
    js: "[[1,2],[2,4,6]]",
  }),
  ...teste({
    entrada: '@mapear (@definir "ativo" 1) [{nome: "A"}; {nome: "B"}]',
    valor: [{ objeto: { nome: "A", ativo: 1 } }, { objeto: { nome: "B", ativo: 1 } }],
  }),
  ...teste({
    entrada: bloco(`
      $ somar = x => y => x + y
      @mapear (somar 2) [ 3 ; 4 ]
    `),
    valor: [5, 6],
    js: "[5,6]",
  }),
  ...teste({
    entrada: '@buscar (0 - 1) 9 [1]',
    erro_execução: "Operação buscar espera índice inteiro não negativo: número (-1)",
  }),
  ...teste({
    entrada: '@buscar 1 9 {}',
    erro_execução: "Operação buscar espera chave textual: número (1)",
  }),
  ...teste({
    entrada: '@definir 1 2 {}',
    erro_execução: "Operação definir espera chave textual: número (1)",
  }),
  ...teste({
    entrada: '@mapear 1 [2]',
    erro_execução: "Operação mapear espera função: número (1)",
  }),
  {
    função: () => {
      const casos = [
        ['o => @buscar "x" 9 o', { objeto: {} }, {}, 9],
        ['o => @buscar "x" 9 o', { objeto: { x: 0 } }, { x: 0 }, 0],
        ['o => @remover "x" o', { objeto: { x: 1, y: 2 } }, { x: 1, y: 2 }, { y: 2 }],
        ['o => @mesclar o { x: 3 }', { objeto: { x: 1 } }, { x: 1 }, { x: 3 }],
        ['k => @definir k 7 {}', "__proto__", "__proto__", { ["__proto__"]: 7 }],
        ['xs => @mapear (x => x * 2) [ ...xs ; 3 ]', [1, 2], [1, 2], [2, 4, 6]],
        ['$ somar = x => y => x + y\nxs => @mapear (somar 2) xs', [3, 4], [3, 4], [5, 6]],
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
  {
    função: () => {
      const função = avaliar('o => @definir "__proto__" 7 o')
      const entrada = { a: 1 }
      const resultado = Function(`return (${valor_para_js(função)})`)()(entrada)
      assert.equal(Object.getPrototypeOf(resultado), Object.prototype)
      assert.equal(Object.hasOwn(resultado, "__proto__"), true)
      assert.equal(resultado.__proto__, 7)
      assert.deepStrictEqual(entrada, { a: 1 })
      const constante = Function(`return ${valor_para_js(avaliar('@definir "__proto__" 7 {}'))}`)()
      assert.equal(Object.hasOwn(constante, "__proto__"), true)
      return true
    },
    argumento: undefined,
    retorno_esperado: true,
  },
]
