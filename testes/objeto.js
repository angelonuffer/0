import { bloco, teste } from "./comum.js"

export default [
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
