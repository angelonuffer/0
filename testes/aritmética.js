import { bloco, teste } from "./comum.js"
import { código_para_símbolos } from "../fonte/código-para-símbolos.js"
import { símbolos_para_árvore } from "../fonte/símbolos-para-árvore.js"
import { árvore_para_valor } from "../fonte/árvore-para-valor.js"
import { valor_para_js } from "../fonte/valor-para-js.js"

export default [
  ...teste({
    entrada: bloco(`
      1
      // comentário
    `),
    símbolos: [
      { número: '1' },
    ],
    árvore: { número: "1" },
    valor: 1,
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      42 + 5
    `),
    símbolos: [
      { número: '42' },
      { operador: '+' },
      { número: '5' },
    ],
    árvore: {
      operação: {
        operador: "+",
        esquerda: { número: "42" },
        direita: { número: "5" },
      },
    },
    valor: 47,
    js: "47",
  }),
  ...teste({
    entrada: bloco(`
      8 - 4
    `),
    js: "4",
  }),
  ...teste({
    entrada: bloco(`
      3 * 4
    `),
    js: "12",
  }),
  ...teste({
    entrada: bloco(`
      8 / 2
    `),
    js: "4",
  }),
  ...teste({
    entrada: "17 % 5",
    símbolos: [{ número: "17" }, { operador: "%" }, { número: "5" }],
    árvore: { operação: { operador: "%", esquerda: { número: "17" }, direita: { número: "5" } } },
    valor: 2,
    js: "2",
  }),
  ...teste({ entrada: "(0 - 17) % 5", valor: -2 }),
  ...teste({ entrada: "17 % (0 - 5)", valor: 2 }),
  ...teste({
    entrada: "2**3**2",
    símbolos: [
      { número: "2" }, { operador: "**" }, { número: "3" },
      { operador: "**" }, { número: "2" },
    ],
    árvore: {
      operação: {
        operador: "**",
        esquerda: { operação: { operador: "**", esquerda: { número: "2" }, direita: { número: "3" } } },
        direita: { número: "2" },
      },
    },
    valor: 64,
    js: "64",
  }),
  ...teste({ entrada: "2 ** (3 ** 2)", valor: 512 }),
  ...teste({ entrada: "2 ** (0 - 3)", valor: 0.125 }),
  ...teste({ entrada: "2 + 3 * 2 ** 3 % 5", valor: 6 }),
  ...teste({ entrada: "20 / 4 % 3 * 3", valor: 6 }),
  ...teste({ entrada: "1 ? 2 ** 3 % 5 : 0", valor: 3 }),
  ...teste({
    entrada: "5 % 0",
    valor: { operação: { operador: "%", esquerda: 5, direita: 0 } },
    js: "5%0",
  }),
  ...teste({
    entrada: "0 ** (0 - 1)",
    valor: { operação: { operador: "**", esquerda: 0, direita: -1 } },
    js: "(0)**-1",
  }),
  ...teste({
    entrada: "2 ** 1024",
    valor: { operação: { operador: "**", esquerda: 2, direita: 1024 } },
  }),
  ...teste({
    entrada: "(0 - 1) ** (1 / 2)",
    valor: { operação: { operador: "**", esquerda: -1, direita: 0.5 } },
    js: "(-1)**0.5",
  }),
  ...teste({
    entrada: "x % 3",
    valor: { operação: { operador: "%", esquerda: { identificador: "x" }, direita: 3 } },
    js: "x%3",
  }),
  ...teste({ entrada: "x ** 2 ** 3", js: "((x)**2)**3" }),
  ...teste({ entrada: "(0 - 2) ** x", js: "(-2)**x" }),
  {
    função: entrada => {
      const árvore = símbolos_para_árvore({ entrada: código_para_símbolos({ entrada, posição: 0 }).valor, posição: 0 }).valor
      return Function("x", `return ${valor_para_js(árvore_para_valor(árvore))}`)(2)
    },
    argumento: "x ** 2 ** 3",
    retorno_esperado: 64,
  },
  ...teste({
    entrada: bloco(`
      2147483647 + 1
    `),
    js: "2147483648",
  }),
  ...teste({
    entrada: bloco(`
      4 - 2 - 1
    `),
    árvore: {
      operação: {
        operador: "-",
        esquerda: {
          operação: {
            operador: "-",
            esquerda: { número: "4" },
            direita: { número: "2" },
          },
        },
        direita: { número: "1" },
      },
    },
    js: "1",
  }),
  ...teste({
    entrada: bloco(`
      2 + 3 * 4
    `),
    árvore: {
      operação: {
        operador: "+",
        esquerda: { número: "2" },
        direita: {
          operação: {
            operador: "*",
            esquerda: { número: "3" },
            direita: { número: "4" },
          },
        },
      },
    },
    js: "14",
  }),
  ...teste({
    entrada: bloco(`
      10 - 6 / 2
    `),
    js: "7",
  }),
  ...teste({
    entrada: bloco(`
      8 / 2 + 3 * 2
    `),
    js: "10",
  }),
  ...teste({
    entrada: bloco(`
      0 * (0 - 1)
    `),
    valor: -0,
    js: "0",
  }),
  ...teste({
    entrada: bloco(`
      (2 + 3) * 4
    `),
    símbolos: [
      { pontuação: '(' },
      { número: '2' },
      { operador: '+' },
      { número: '3' },
      { pontuação: ')' },
      { operador: '*' },
      { número: '4' },
    ],
    árvore: {
      operação: {
        operador: "*",
        esquerda: {
          operação: {
            operador: "+",
            esquerda: { número: "2" },
            direita: { número: "3" },
          },
        },
        direita: { número: "4" },
      },
    },
    valor: 20,
    js: "20",
  }),
  ...teste({
    entrada: bloco(`
      10 - (6 / 2)
    `),
    js: "7",
  }),
  ...teste({
    entrada: bloco(`
      2 * (3 + (4 * 5))
    `),
    árvore: {
      operação: {
        operador: "*",
        esquerda: { número: "2" },
        direita: {
          operação: {
            operador: "+",
            esquerda: { número: "3" },
            direita: {
              operação: {
                operador: "*",
                esquerda: { número: "4" },
                direita: { número: "5" },
              },
              agrupado: true,
            },
          },
          agrupado: true,
        },
      },
    },
    valor: 46,
    js: "46",
  }),
  ...teste({
    entrada: bloco(`
      1 + 2 * 3 - 4 / 2
    `),
    js: "5",
  }),
  ...teste({
    entrada: bloco(`
      +
    `),
    símbolos: [
      { operador: '+' },
    ],
    árvore: { erro: "\"!\" | \"(\" | \"[\" | \"{\" | \"@\" | \"#\" | \"$\" | identificador | modelo_texto | número | texto", posição: 0 },
    erro: bloco(`
      testar.js
      1: +
         ^ 1
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | "$" | identificador | modelo_texto | número | texto
    `)
  }),
  ...teste({
    entrada: bloco(`
      1 +
    `),
    erro: bloco(`
      testar.js
      1: 1 +
            ^ 4
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `)
  }),
  ...teste({
    entrada: bloco(`
      (1 + 2
    `),
    erro: bloco(`
      testar.js
      1: (1 + 2
               ^ 7
      Erro de sintaxe. Esperava:
        ")"
    `)
  }),
  ...teste({
    entrada: bloco(`
      (1 + 2 3
    `),
    erro: bloco(`
      testar.js
      1: (1 + 2 3
                 ^ 9
      Erro de sintaxe. Esperava:
        ")"
    `)
  }),
  ...teste({
    entrada: bloco(`
      (1 + 2 a
    `),
    erro: bloco(`
      testar.js
      1: (1 + 2 a
                 ^ 9
      Erro de sintaxe. Esperava:
        ")"
    `)
  }),
  ...teste({
    entrada: bloco(`
      1 )
    `),
    erro: bloco(`
      testar.js
      1: 1 )
           ^ 3
      Erro de sintaxe. Esperava:
        fim da entrada
    `)
  }),
  ...teste({
    entrada: bloco(`
      * 2
    `),
    erro: bloco(`
      testar.js
      1: * 2
         ^ 1
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | "$" | identificador | modelo_texto | número | texto
    `)
  }),
  ...teste({
    entrada: "  +",
    árvore: {
      erro: "\"!\" | \"(\" | \"[\" | \"{\" | \"@\" | \"#\" | \"$\" | identificador | modelo_texto | número | texto",
      posição: 2,
    },
  }),
  ...teste({
    entrada: "1 &&",
    erro: bloco(`
      testar.js
      1: 1 &&
             ^ 5
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
  ...teste({
    entrada: "1 ||",
    erro: bloco(`
      testar.js
      1: 1 ||
             ^ 5
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
  ...teste({
    entrada: "!",
    erro: bloco(`
      testar.js
      1: !
          ^ 2
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
]
