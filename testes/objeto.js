import { bloco, teste } from "./comum.js"
import assert from "node:assert/strict"
import { avaliar } from "../fonte/módulo.js"
import { aplicar_função } from "../fonte/árvore-para-valor.js"
import { valor_para_js } from "../fonte/valor-para-js.js"

export default [
  ...teste({
    entrada: '{ a: 1 ; -"a" ; b: 2 }',
    árvore: {
      objeto: { a: { número: "1" }, b: { número: "2" } },
      membros: [
        ["a", { número: "1" }],
        { remoção: "a" },
        ["b", { número: "2" }],
      ],
    },
    valor: { objeto: { b: 2 } },
    js: '({"b":2})',
  }),
  ...teste({
    entrada: bloco(`
      $ original = { a: 1 ; b: 2 }
      [ original ; { ...original ; -"a" } ; { ...original ; -"ausente" } ]
    `),
    valor: [{ objeto: { a: 1, b: 2 } }, { objeto: { b: 2 } }, { objeto: { a: 1, b: 2 } }],
    js: '[({"a":1,"b":2}),({"b":2}),({"a":1,"b":2})]',
  }),
  ...teste({
    entrada: '{ a: 1 ; -"a" ; a: 2 ; -"a" ; ...{ a: 3 } }',
    valor: { objeto: { a: 3 } },
    js: '({"a":3})',
  }),
  ...teste({
    entrada: '{ ...{ "__proto__": 1 ; "": 2 } ; -"__proto__" ; -"" ; -"ausente" }',
    valor: { objeto: {} },
    js: '({})',
  }),
  {
    função: () => {
      const casos = [
        ['o => { ...o ; -"x" }', { y: 2 }],
        ['o => { -"x" ; ...o }', { x: 1, y: 2 }],
        ['o => { ...o ; -"x" ; x: 3 }', { y: 2, x: 3 }],
        ['o => { ...o ; x: 3 ; -"x" ; -"x" }', { y: 2 }],
        ['o => { ...o ; -"x" ; ...o }', { y: 2, x: 1 }],
      ]
      for (const [código, esperado] of casos) {
        const função = avaliar(código)
        const original = { x: 1, y: 2 }
        const interpretado = aplicar_função(função, { objeto: original })
        const executável = Function(`return (${valor_para_js(função)})`)()
        const gerado = executável(original)
        assert.deepStrictEqual(interpretado.objeto, esperado)
        assert.deepStrictEqual(gerado, esperado)
        assert.notStrictEqual(interpretado.objeto, original)
        assert.notStrictEqual(gerado, original)
        assert.deepStrictEqual(original, { x: 1, y: 2 })
      }
      return true
    },
    argumento: undefined,
    retorno_esperado: true,
  },
  {
    função: () => {
      const função = avaliar('o => { ...o ; -"__proto__" ; a: 3 }')
      const entrada = { ["__proto__"]: 1, a: 2 }
      const resultado = Function(`return (${valor_para_js(função)})`)()(entrada)
      assert.equal(Object.getPrototypeOf(resultado), Object.prototype)
      assert.equal(Object.hasOwn(resultado, "__proto__"), false)
      assert.equal(Object.hasOwn(entrada, "__proto__"), true)
      assert.equal(resultado.a, 3)
      return true
    },
    argumento: undefined,
    retorno_esperado: true,
  },
  {
    função: () => {
      const função = avaliar('f => { a: f 1 ; -"a" ; b: f 2 }')
      const chamadas = []
      const executável = Function(`return (${valor_para_js(função)})`)()
      assert.deepStrictEqual(executável(valor => {
        chamadas.push(valor)
        return valor
      }), { b: 2 })
      assert.deepStrictEqual(chamadas, [1, 2])
      return true
    },
    argumento: undefined,
    retorno_esperado: true,
  },
  {
    função: () => {
      for (const código of [
        'f => { a: f 1 ; -"a" }',
        'f => { a: [ f 1 ] ; -"a" }',
      ]) {
        assert.throws(() => aplicar_função(avaliar(código), 7), /Aplicação de valor não aplicável/)
      }
      return true
    },
    argumento: undefined,
    retorno_esperado: true,
  },
  {
    função: () => {
      const função = avaliar('o => { ...o ; -"\\n" }')
      const entrada = { "\\n": 1, n: 2 }
      const resultado = Function(`return (${valor_para_js(função)})`)()(entrada)
      assert.deepStrictEqual(resultado, { n: 2 })
      assert.deepStrictEqual(entrada, { "\\n": 1, n: 2 })
      return true
    },
    argumento: undefined,
    retorno_esperado: true,
  },
  ...teste({
    entrada: '{ nome: 1 } "idade"',
    erro_execução: 'Chave inexistente em objeto: texto ("idade"). AST: {"aplicação":{"função":{"objeto":{"nome":{"número":"1"}}},"argumento":{"texto":"\\"idade\\""}}}',
  }),
  ...teste({
    entrada: '{ } "__proto__"',
    erro_execução: 'Chave inexistente em objeto: texto ("__proto__"). AST: {"aplicação":{"função":{"objeto":{}},"argumento":{"texto":"\\"__proto__\\""}}}',
  }),
  ...teste({
    entrada: "{ } 1",
    erro_execução: 'Chave inválida para objeto: número (1). AST: {"aplicação":{"função":{"objeto":{}},"argumento":{"número":"1"}}}',
  }),
  ...teste({
    entrada: "{ ...desconhecido } 1",
    erro_execução: 'Chave inválida para objeto: número (1). AST: {"aplicação":{"função":{"objeto":{},"membros":[{"espalhamento":{"identificador":"desconhecido"}}]},"argumento":{"número":"1"}}}',
  }),
  ...teste({
    entrada: '{ ...desconhecido } "nome"',
    valor: {
      aplicação: {
        função: { objeto: {}, membros: [{ espalhamento: { identificador: "desconhecido" } }] },
        argumento: "nome",
      },
    },
  }),
  ...teste({
    entrada: bloco(`
      { "nome": "Alice" ; "idade": 42 }
    `),
    símbolos: [
      { pontuação: '{' },
      { texto: '"nome"' },
      { pontuação: ':' },
      { texto: '"Alice"' },
      { pontuação: ';' },
      { texto: '"idade"' },
      { pontuação: ':' },
      { número: '42' },
      { pontuação: '}' },
    ],
    árvore: {
      objeto: {
        nome: { texto: '"Alice"' },
        idade: { número: '42' },
      },
    },
    valor: {
      objeto: {
        nome: "Alice",
        idade: 42,
      },
    },
    js: '({"nome":"Alice","idade":42})',
  }),
  ...teste({
    entrada: bloco(`
      { nome: "Alice" ; idade: 42 }
    `),
    símbolos: [
      { pontuação: '{' },
      { identificador: 'nome' },
      { pontuação: ':' },
      { texto: '"Alice"' },
      { pontuação: ';' },
      { identificador: 'idade' },
      { pontuação: ':' },
      { número: '42' },
      { pontuação: '}' },
    ],
    árvore: {
      objeto: {
        nome: { texto: '"Alice"' },
        idade: { número: '42' },
      },
    },
    valor: {
      objeto: {
        nome: "Alice",
        idade: 42,
      },
    },
    js: '({"nome":"Alice","idade":42})',
  }),
  ...teste({
    entrada: bloco(`
      { "perfil": { "ativo": 1 } ; }
    `),
    árvore: {
      objeto: {
        perfil: {
          objeto: {
            ativo: { número: '1' },
          },
        },
      },
    },
    valor: {
      objeto: {
        perfil: {
          objeto: {
            ativo: 1,
          },
        },
      },
    },
    js: '({"perfil":({"ativo":1})})',
  }),
  ...teste({
    entrada: bloco(`
      { }
    `),
    símbolos: [
      { pontuação: '{' },
      { pontuação: '}' },
    ],
    árvore: { objeto: {} },
    valor: { objeto: {} },
    js: '({})',
  }),
  ...teste({
    entrada: bloco(`
      { "nome": "Alice" } "nome"
    `),
    js: '"Alice"',
  }),
  ...teste({
    entrada: bloco(`
      { "perfil": { "ativo": 1 } } "perfil"
    `),
    js: '({"ativo":1})',
  }),
  ...teste({
    entrada: bloco(`
      $ pessoa = { "nome": "Alice" }
      pessoa "nome"
    `),
    js: '"Alice"',
  }),
  ...teste({
    entrada: bloco(`
      $ pessoa = { "nome": "Alice" ; "idade": 42 }
      { ...pessoa ; "ativo": 1 }
    `),
    js: '({"nome":"Alice","idade":42,"ativo":1})',
  }),
  ...teste({
    entrada: bloco(`
      $ pessoa = { "nome": "Alice" }
      { "nome": "Beatriz" ; ...pessoa }
    `),
    js: '({"nome":"Alice"})',
  }),
  ...teste({
    entrada: bloco(`
      $ pessoa = { "nome": "Alice" }
      { ...pessoa ; "nome": "Beatriz" }
    `),
    js: '({"nome":"Beatriz"})',
  }),
  ...teste({
    entrada: bloco(`
      { "incrementar": x => x + 1 }
    `),
    símbolos: [
      { pontuação: '{' },
      { texto: '"incrementar"' },
      { pontuação: ':' },
      { identificador: 'x' },
      { operador: '=>' },
      { identificador: 'x' },
      { operador: '+' },
      { número: '1' },
      { pontuação: '}' },
    ],
    árvore: {
      objeto: {
        incrementar: {
          função: {
            parâmetro: 'x',
            corpo: {
              operação: {
                operador: '+',
                esquerda: { identificador: 'x' },
                direita: { número: '1' },
              },
            },
          },
        },
      },
    },
    js: '({"incrementar":(x)=>x+1})',
  }),
  ...teste({
    entrada: bloco(`
      $ operacoes = { "incrementar": x => x + 1 }
      operacoes "incrementar" 4
    `),
    js: "5",
  }),
  ...teste({
    entrada: bloco(`
      $ fator = 3
      $ operacoes = { "multiplicar": x => x * fator }
      operacoes "multiplicar" 4
    `),
    js: "12",
  }),
  ...teste({
    entrada: "{ nome 1 }",
    erro: bloco(`
      testar.js
      1: { nome 1 }
                ^ 8
      Erro de sintaxe. Esperava:
        ":"
    `),
  }),
  ...teste({
    entrada: "{ nome: }",
    erro: bloco(`
      testar.js
      1: { nome: }
                 ^ 9
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
  ...teste({
    entrada: "{ nome: 1",
    erro: bloco(`
      testar.js
      1: { nome: 1
                  ^ 10
      Erro de sintaxe. Esperava:
        "}"
    `),
  }),
]
