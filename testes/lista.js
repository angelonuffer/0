import { bloco, teste } from "./comum.js"

export default [
  ...teste({
    entrada: "[ 10 ] (0 - 1)",
    erro_execução: 'Índice inválido para lista: número (-1). AST: {"aplicação":{"função":{"lista":[{"número":"10"}]},"argumento":{"operação":{"operador":"-","esquerda":{"número":"0"},"direita":{"número":"1"}},"agrupado":true}}}',
  }),
  ...teste({
    entrada: '[ 10 ] "0"',
    erro_execução: 'Índice inválido para lista: texto ("0"). AST: {"aplicação":{"função":{"lista":[{"número":"10"}]},"argumento":{"texto":"\\"0\\""}}}',
  }),
  ...teste({
    entrada: '[ 10 ] desconhecido',
    valor: { aplicação: { função: [10], argumento: { identificador: "desconhecido" } } },
  }),
  ...teste({
    entrada: '"abc" desconhecido:',
    valor: { aplicação: { função: "abc", argumento: { fatia: { início: { identificador: "desconhecido" }, fim: undefined } } } },
  }),
  ...teste({
    entrada: "[ 10 ] 1",
    erro_execução: 'Índice fora dos limites para lista: número (1). AST: {"aplicação":{"função":{"lista":[{"número":"10"}]},"argumento":{"número":"1"}}}',
  }),
  ...teste({
    entrada: '"abc" (3 / 2)',
    erro_execução: 'Índice inválido para texto: número (1.5). AST: {"aplicação":{"função":{"texto":"\\"abc\\""},"argumento":{"operação":{"operador":"/","esquerda":{"número":"3"},"direita":{"número":"2"}},"agrupado":true}}}',
  }),
  ...teste({
    entrada: "[ 10 ; 20 ; 30 ; 40 ] (1 + 1):3",
    valor: [30],
  }),
  ...teste({
    entrada: "[ 10 ; 20 ; 30 ] (1 + 1)",
    valor: 30,
  }),
  ...teste({
    entrada: bloco(`
      [ 2 ; 3 ]
    `),
    símbolos: [
      { pontuação: '[' },
      { número: '2' },
      { pontuação: ';' },
      { número: '3' },
      { pontuação: ']' },
    ],
    árvore: {
      lista: [
        { número: '2' },
        { número: '3' },
      ],
    },
    valor: [2, 3],
    js: "[2,3]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 2 ; 3 ]
      lista 0
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'lista' },
      { pontuação: '=' },
      { pontuação: '[' },
      { número: '2' },
      { pontuação: ';' },
      { número: '3' },
      { pontuação: ']' },
      { identificador: 'lista' },
      { número: '0' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'lista', valor: { lista: [ { número: '2' }, { número: '3' } ] } } },
        { aplicação: { função: { identificador: 'lista' }, argumento: { número: '0' } } },
      ],
    },
    valor: 2,
    js: "2",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [
        4 ;
        5 ;
        6 ;
        7 ;
      ]
      \`\${lista 0} \${lista 1} \${lista 2} \${lista 3}\`
    `),
    js: "\"4 5 6 7\"",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 2 ; 3 ]
      lista 1
    `),
    js: "3",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 2 ; 3 ]
      #lista
    `),
    js: "2",
  }),
  ...teste({
    entrada: bloco(`
      $lista = [[ 1 ; 2 ] ; [ 3 ; 4 ]]
      lista 0 1
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'lista' },
      { pontuação: '=' },
      { pontuação: '[' },
      { pontuação: '[' },
      { número: '1' },
      { pontuação: ';' },
      { número: '2' },
      { pontuação: ']' },
      { pontuação: ';' },
      { pontuação: '[' },
      { número: '3' },
      { pontuação: ';' },
      { número: '4' },
      { pontuação: ']' },
      { pontuação: ']' },
      { identificador: 'lista' },
      { número: '0' },
      { número: '1' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'lista', valor: { lista: [ { lista: [ { número: '1' }, { número: '2' } ] }, { lista: [ { número: '3' }, { número: '4' } ] } ] } } },
        {
          aplicação: {
            função: {
              aplicação: {
                função: {
                  identificador: 'lista',
                },
                argumento: {
                  número: '0',
                },
              },
            },
            argumento: {
              número: '1',
            },
          },
        },
      ],
    },
    valor: 2,
    js: "2",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 1 ; 2 ; 3 ]
      lista 2
    `),
    js: "3",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 10 ; 20 ; 30 ]
      lista 1 + 1
    `),
    js: "21",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 10 ; 20 ; 30 ; 40 ]
      lista 1:
    `),
    árvore: {
      bloco: [
        { associação: { identificador: 'lista', valor: { lista: [{ número: '10' }, { número: '20' }, { número: '30' }, { número: '40' }] } } },
        { aplicação: { função: { identificador: 'lista' }, argumento: { fatia: { início: 1 } } } },
      ],
    },
    js: "[20,30,40]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 10 ; 20 ; 30 ; 40 ]
      lista :3
    `),
    js: "[10,20,30]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 10 ; 20 ; 30 ; 40 ]
      lista 1:3
    `),
    js: "[20,30]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 10 ; 20 ; 30 ; 40 ]
      $ início = 1
      $ fim = 3
      lista início:fim
    `),
    js: "[20,30]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 10 ; 20 ; 30 ; 40 ]
      $ início = 1
      lista início:
    `),
    js: "[20,30,40]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista = [ 10 ; 20 ; 30 ; 40 ]
      $ fim = 3
      lista :fim
    `),
    js: "[10,20,30]",
  }),
  ...teste({
    entrada: bloco(`
      $ texto = "abcdef"
      texto 2:5
    `),
    js: "\"cde\"",
  }),
  ...teste({
    entrada: bloco(`
      $ lista_1 = [ 10 ; 20 ; 30 ]
      $ lista_2 = [ lista_1 2 ; 40 ]
      lista_2 0
    `),
    js: "30",
  }),
  ...teste({
    entrada: bloco(`
      $ lista_1 = [ 10 ; 20 ; 30 ]
      $ lista_2 = [ ...lista_1 ; 40 ]
      lista_2
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'lista_1' },
      { pontuação: '=' },
      { pontuação: '[' },
      { número: '10' },
      { pontuação: ';' },
      { número: '20' },
      { pontuação: ';' },
      { número: '30' },
      { pontuação: ']' },
      { pontuação: '$' },
      { identificador: 'lista_2' },
      { pontuação: '=' },
      { pontuação: '[' },
      { pontuação: '...' },
      { identificador: 'lista_1' },
      { pontuação: ';' },
      { número: '40' },
      { pontuação: ']' },
      { identificador: 'lista_2' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'lista_1', valor: { lista: [ { número: '10' }, { número: '20' }, { número: '30' } ] } } },
        { associação: { identificador: 'lista_2', valor: { lista: [ { espalhamento: { identificador: 'lista_1' } }, { número: '40' } ] } } },
        { identificador: 'lista_2' },
      ],
    },
    valor: [10, 20, 30, 40],
    js: "[10,20,30,40]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista_1 = [ 10 ; 20 ]
      $ lista_2 = [ 30 ; 40 ]
      $ lista_3 = [ ...lista_1 ; ...lista_2 ]
      lista_3
    `),
    js: "[10,20,30,40]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista_1 = [ 10 ; 20 ]
      $ lista_2 = [ ...lista_1 ; 30 ]
      $ lista_3 = [ ...lista_2 ; 40 ]
      lista_3
    `),
    js: "[10,20,30,40]",
  }),
  ...teste({
    entrada: bloco(`
      $ lista_1 = [ 20 ; 30 ]
      $ lista_2 = [ 50 ; 60 ]
      $ lista_3 = [ 10 ; ...lista_1 ; 40 ; ...lista_2 ; 70 ]
      lista_3
    `),
    js: "[10,20,30,40,50,60,70]",
  }),
  ...teste({
    entrada: "[ 1 ; 2",
    erro: bloco(`
      testar.js
      1: [ 1 ; 2
                ^ 8
      Erro de sintaxe. Esperava:
        "]"
    `),
  }),
  ...teste({
    entrada: "[ ... ]",
    erro: bloco(`
      testar.js
      1: [ ... ]
               ^ 7
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
]
