import { bloco, teste } from "./comum.js"
import { aplicar_função, árvore_para_valor, símbolo_limite_recursão } from "../fonte/árvore-para-valor.js"

export default [
  {
    função: () => {
      const função = árvore_para_valor(
        { função: { parâmetro: { lista: ["x"] }, corpo: { identificador: "x" } } },
        new Map([[símbolo_limite_recursão, 1]]),
      )
      try { aplicar_função(função, []) } catch {}
      return aplicar_função(função, [42])
    },
    argumento: undefined,
    retorno_esperado: 42,
  },
  ...teste({
    entrada: "1 2",
    erro_execução: 'Aplicação de valor não aplicável: número (1). AST: {"aplicação":{"função":{"número":"1"},"argumento":{"número":"2"}}}',
  }),
  ...teste({
    entrada: "({ nome } => nome) 1",
    erro_execução: 'Parâmetro espera objeto, recebeu número (1). Padrão: {"objeto":{"nome":"nome"}}',
  }),
  ...teste({
    entrada: '([ x ] => x) "texto"',
    erro_execução: 'Parâmetro espera lista, recebeu texto ("texto"). Padrão: {"lista":["x"]}',
  }),
  ...teste({
    entrada: '([ x ] => x) { ...desconhecido }',
    erro_execução: 'Parâmetro espera lista, recebeu objeto. Padrão: {"lista":["x"]}',
  }),
  ...teste({
    entrada: '({ perfil: { nome } } => nome) { perfil: 2 }',
    erro_execução: 'Parâmetro espera objeto, recebeu número (2). Padrão: {"objeto":{"nome":"nome"}}',
  }),
  ...teste({
    entrada: "({ nome } => nome) { }",
    erro_execução: 'Parâmetro ausente: chave "nome" em objeto. Padrão: {"objeto":{"nome":"nome"}}',
  }),
  ...teste({
    entrada: '({ perfil: { nome: apelido } ; ...resto } => apelido) { perfil: { idade: 42 } }',
    erro_execução: 'Parâmetro ausente: chave "nome" em objeto. Padrão: {"objeto":{"nome":"apelido"}}',
  }),
  ...teste({
    entrada: "([ primeiro ; segundo ] => segundo) [ 1 ]",
    erro_execução: 'Parâmetro ausente: índice 1 em lista. Padrão: {"lista":["primeiro","segundo"]}',
  }),
  ...teste({
    entrada: "desconhecido 1",
    valor: { aplicação: { função: { identificador: "desconhecido" }, argumento: 1 } },
  }),
  ...teste({
    entrada: "({ nome } => nome) desconhecido",
    valor: {
      aplicação: {
        função: { função: { parâmetro: { objeto: { nome: "nome" } }, corpo: { identificador: "nome" }, ambiente: {} } },
        argumento: { identificador: "desconhecido" },
      },
    },
  }),
  ...teste({
    entrada: "(x => x ? [ 1 ] 2 : 7) 0",
    valor: 7,
  }),
  ...teste({
    entrada: bloco(`
      (x =>
        | x > 0 => [ 1 ] 2
        7
      ) 0
    `),
    valor: 7,
  }),
  ...teste({
    entrada: "([{ dados: [ primeiro ; ...resto ] }] => primeiro) [ { dados: [ 7 ; 8 ] } ]",
    valor: 7,
  }),
  ...teste({
    entrada: "[ { valor: (x => x) 4 } ; [ 5 ; 6 ] ]",
    valor: [{ objeto: { valor: 4 } }, [5, 6]],
  }),
  ...teste({
    entrada: bloco(`
      ({ nome } => nome) { nome: "Alice" }
    `),
    valor: "Alice",
  }),
  ...teste({
    entrada: bloco(`
      ({ nome: apelido ; idade } => apelido) { nome: "Alice" ; idade: 42 }
    `),
    valor: "Alice",
  }),
  ...teste({
    entrada: bloco(`
      ({ perfil: { ativo } } => ativo) { perfil: { ativo: 1 } }
    `),
    valor: 1,
  }),
  ...teste({
    entrada: bloco(`
      ({ nome ; ...resto } => resto) { nome: "Alice" ; idade: 42 }
    `),
    valor: {
      objeto: {
        idade: 42,
      },
    },
  }),
  ...teste({
    entrada: bloco(`
      ([ primeiro ; segundo ] => segundo) [ 10 ; 20 ]
    `),
    valor: 20,
  }),
  ...teste({
    entrada: bloco(`
      ([ primeiro ; segundo ; ...restantes ] => restantes) [ 10 ; 20 ; 30 ; 40 ]
    `),
    valor: [30, 40],
  }),
  ...teste({
    entrada: bloco(`
      ([ primeiro ; ...restantes ; segundo ] => segundo) [ 10 ; 20 ; 30 ]
    `),
    erro: bloco(`
      testar.js
      1: ([ primeiro ; ...restantes ; segundo ] => segundo) [ 10 ; 20 ; 30 ]
                                                ^ 40
      Erro de sintaxe. Esperava:
        ")"
    `),
  }),
  ...teste({
    entrada: bloco(`
      ({ nome ; ...resto ; idade } => resto) { nome: "Alice" ; idade: 42 }
    `),
    erro: bloco(`
      testar.js
      1: ({ nome ; ...resto ; idade } => resto) { nome: "Alice" ; idade: 42 }
                 ^ 9
      Erro de sintaxe. Esperava:
        ":"
    `),
  }),
  ...teste({
    entrada: bloco(`
      $ dobrar = x => x * 2
      3 |> dobrar
    `),
    símbolos: [
      { pontuação: "$" },
      { identificador: "dobrar" },
      { pontuação: "=" },
      { identificador: "x" },
      { operador: "=>" },
      { identificador: "x" },
      { operador: "*" },
      { número: "2" },
      { número: "3" },
      { operador: "|>" },
      { identificador: "dobrar" },
    ],
    valor: 6,
    js: "6",
  }),
  ...teste({
    entrada: bloco(`
      $ somar = x => y => x + y
      3 |> somar 2
    `),
    valor: 5,
  }),
  ...teste({
    entrada: bloco(`
      x => x + 1
    `),
    símbolos: [
      { identificador: "x" },
      { operador: "=>" },
      { identificador: "x" },
      { operador: "+" },
      { número: "1" },
    ],
    árvore: {
      função: {
        parâmetro: "x",
        corpo: {
          operação: {
            operador: "+",
            esquerda: { identificador: "x" },
            direita: { número: "1" },
          },
        },
      },
    },
    valor: {
      função: {
        parâmetro: "x",
        corpo: {
          operação: {
            operador: "+",
            esquerda: { identificador: "x" },
            direita: 1,
          },
        },
      },
    },
    js: "(x)=>x+1",
  }),
  ...teste({
    entrada: bloco(`
      (x => x + 1) 4
    `),
    valor: 5,
  }),
  ...teste({
    entrada: bloco(`
      $ incrementar = x => x + 1
      incrementar 4
    `),
    valor: 5,
  }),
  ...teste({
    entrada: bloco(`
      $ fator = 3
      $ multiplicar = x => x * fator
      multiplicar 4
    `),
    valor: 12,
  }),
  ...teste({
    entrada: bloco(`
      $ x = 10
      x => x + 1
    `),
    js: "(x)=>x+1",
  }),
  ...teste({
    entrada: bloco(`
      $ somar = x => y => x + y
      somar 2 3
    `),
    valor: 5,
  }),
  ...teste({
    entrada: bloco(`
      x =>
        $ y = x + 1
        y + 3
    `),
    valor: {
      função: {
        parâmetro: "x",
        corpo: {
          operação: {
            operador: "+",
            esquerda: { operação: {
              operador: "+",
              esquerda: { identificador: "x" },
              direita: 1,
            } },
            direita: 3,
          },
        },
        ambiente: {},
      },
    },
    js: "(x)=>x+1+3",
  }),
  ...teste({
    entrada: bloco(`
      x => (
        $ y = x + 1
        y + 3
      )
    `),
    árvore: {
      erro: "\"!\" | \"(\" | \"[\" | \"{\" | \"@\" | \"#\" | identificador | modelo_texto | número | texto",
      posição: 9,
    },
  }),
  ...teste({
    entrada: bloco(`
      x =>
        $ y = x + 1
        | y > 0 => y
        0
    `),
    árvore: {
      função: {
        parâmetro: "x",
        corpo: {
          bloco: [
            { associação: { identificador: "y", valor: { operação: {
              operador: "+",
              esquerda: { identificador: "x" },
              direita: { número: "1" },
            } } } },
            { guarda: {
              condição: { operação: {
                operador: ">",
                esquerda: { identificador: "y" },
                direita: { número: "0" },
              } },
              corpo: { identificador: "y" },
            } },
            { número: "0" },
          ],
        },
      },
    },
  }),
  ...teste({
    entrada: bloco(`
      (x =>
        $ y = x + 1
        | y > 0 => y
        0
      ) 4
    `),
    valor: 5,
  }),
  ...teste({
    entrada: bloco(`
      x =>
        $ y = x + 1
        | y > 0 => y
        0
    `),
    js: "(x)=>x+1>0?x+1:0",
  }),
  ...teste({
    entrada: bloco(`
      x =>
        $ unused = 1 / 0
        $ y = x + 1
        | y > 0 => y
        0
    `),
    js: "(x)=>x+1>0?x+1:0",
  }),
  ...teste({
    entrada: bloco(`
      (x =>
        | x > 0 => x
        0
      ) 0
    `),
    valor: 0,
  }),
  ...teste({
    entrada: bloco(`
      $ f = x => f x
      f 1
    `),
    erro_execução: 'Recursão excedeu o limite de 512 aplicações na função "f"',
  }),
  ...teste({
    entrada: bloco(`
      $ f = x => g x
      $ g = x => f x
      f 1
    `),
    erro_execução: 'Recursão excedeu o limite de 512 aplicações na função "f"',
  }),
  ...teste({
    entrada: bloco(`
      $ f = x => x > 0 ? f (x - 1) : 0
      f 100
    `),
    valor: 0,
  }),
  ...teste({
    entrada: bloco(`
      $ x = x
      x
    `),
    erro_execução: 'Recursão infinita na associação "x"',
  }),
  ...teste({
    entrada: "x =>",
    erro: bloco(`
      testar.js
      1: x =>
             ^ 5
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
  ...teste({
    entrada: bloco(`
      x =>
        | x > 0 =>
    `),
    erro: bloco(`
      testar.js
      2:   | x > 0 =>
                     ^ 13
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
  ...teste({
    entrada: bloco(`
      x =>
        | x > 0
        0
    `),
    erro: bloco(`
      testar.js
      3:   0
           ^ 3
      Erro de sintaxe. Esperava:
        "=>"
    `),
  }),
]
