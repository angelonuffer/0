import { bloco, teste } from "./comum.js"
import { código_para_símbolos } from "../fonte/código-para-símbolos.js"
import { direita, item } from "../fonte/dialeto.js"

const analisar = entrada => {
  const resultado = código_para_símbolos({ entrada, posição: 0 })
  return resultado.erro ? resultado : resultado.valor
}

export default [
  {
    função: () => direita(item, código_para_símbolos)({ entrada: "!abc", posição: 0 }),
    retorno_esperado: {
      valor: [
        { tipo: "identificador", valor: "abc", identificador: "abc", início: 1, fim: 4, linha: 1 },
        { tipo: "fim" },
      ],
      posição: 4,
    },
  },
  {
    função: () => código_para_símbolos({ entrada: " \r\n\nabc", posição: 4 }),
    retorno_esperado: {
      valor: [
        { tipo: "identificador", valor: "abc", identificador: "abc", início: 4, fim: 7, linha: 3 },
        { tipo: "fim" },
      ],
      posição: 7,
    },
  },
  {
    função: () => código_para_símbolos({ entrada: "\r\nabc", posição: 1 }),
    retorno_esperado: {
      valor: [
        { tipo: "identificador", valor: "abc", identificador: "abc", início: 2, fim: 5, linha: 2 },
        { tipo: "fim" },
      ],
      posição: 5,
    },
  },
  {
    função: () => {
      const analisador = código_para_símbolos
      const falha = analisador({ entrada: '"a', posição: 0 })
      const primeiro = analisador({ entrada: "x", posição: 0 })
      const segundo = analisador({ entrada: "y", posição: 0 })
      return {
        falha,
        primeiro: primeiro.valor.map(token => token.valor),
        segundo: segundo.valor.map(token => token.valor),
      }
    },
    retorno_esperado: {
      falha: { erro: "Erro léxico na posição 2", posição: 2 },
      primeiro: ["x", undefined],
      segundo: ["y", undefined],
    },
  },
  {
    função: () => {
      const entrada = new Proxy(Object("a \n"), {
        get: (texto, propriedade) => {
          if (!/^(0|[1-9]\d*)$/.test(String(propriedade))) {
            throw new Error(`Acesso direto à entrada: ${String(propriedade)}`)
          }
          return texto[propriedade]
        },
      })
      const tokens = analisar(entrada)
      return {
        valor: tokens[0].valor,
        fim_da_entrada: tokens.fim_da_entrada,
        enumerável: Object.keys(tokens).includes("fim_da_entrada"),
      }
    },
    retorno_esperado: { valor: "a", fim_da_entrada: 3, enumerável: false },
  },
  {
    função: analisar,
    argumento: "𐐀x²\r\n/* a\r\n /* b */\n*/42",
    retorno_esperado: [
      { tipo: "identificador", valor: "𐐀x²", identificador: "𐐀x²", início: 0, fim: 4, linha: 1 },
      { tipo: "número", valor: "42", número: "42", início: 23, fim: 25, linha: 4 },
      { tipo: "fim" },
    ],
  },
  {
    função: entrada => analisar(entrada).map(({ tipo, valor }) => [tipo, valor]),
    argumento: "`a${ {x: `b${y}`} }c${z}d`",
    retorno_esperado: [
      ["modelo_texto", "`a${"], ["pontuação", "{"], ["identificador", "x"],
      ["pontuação", ":"], ["modelo_texto", "`b${"], ["identificador", "y"],
      ["modelo_texto", "}`"], ["pontuação", "}"], ["modelo_texto", "}c${"],
      ["identificador", "z"], ["modelo_texto", "}d`"], ["fim", undefined],
    ],
  },
  {
    função: entrada => analisar(entrada).map(({ tipo, valor }) => [tipo, valor]),
    argumento: "`a${`x`} resto",
    retorno_esperado: [
      ["modelo_texto", "`a${"], ["modelo_texto", "`x`"], ["pontuação", "}"],
      ["identificador", "resto"], ["fim", undefined],
    ],
  },
  {
    função: entrada => analisar(entrada).map(({ tipo, valor }) => [tipo, valor]),
    argumento: "?? ? => >= <= === !== == != && || |> ** | + * / % > < ! - ... =",
    retorno_esperado: [
      ...["??", "?", "=>", ">=", "<=", "===", "!==", "==", "!=", "&&", "||", "|>", "**", "|", "+", "*", "/", "%", ">", "<", "!", "-"].map(valor => ["operador", valor]),
      ["pontuação", "..."], ["pontuação", "="], ["fim", undefined],
    ],
  },
  ...[
    ["\"texto", 6],
    ["`a${x", 5],
    ["/* a /* b */", 12],
    ["abc .", 4],
    ["x\uD801", 1],
  ].map(([argumento, posição]) => ({
    função: analisar,
    argumento,
    retorno_esperado: { erro: `Erro léxico na posição ${posição}`, posição },
  })),
  {
    função: () => {
      const texto = "a".repeat(10000)
      const entrada = `${texto} /*${texto}*/\n${"1 ".repeat(10000)}`
      const tokens = analisar(entrada)
      return {
        identificador: tokens[0].valor.length,
        primeiro_número: tokens[1].linha,
        quantidade: tokens.length,
        fim_da_entrada: tokens.fim_da_entrada,
      }
    },
    retorno_esperado: { identificador: 10000, primeiro_número: 2, quantidade: 10002, fim_da_entrada: 40006 },
  },
  ...["", " \n// comentário", "42", "42 \n/* comentário */"].map(entrada => ({
    função: entrada => JSON.stringify(analisar(entrada).at(-1)),
    argumento: entrada,
    retorno_esperado: '{"tipo":"fim"}',
  })),
  ...teste({
    entrada: "1 +  \n",
    erro: bloco(`
      testar.js
      2: ${""}
         ^ 1
      Erro de sintaxe. Esperava:
        "!" | "(" | "[" | "{" | "@" | "#" | identificador | modelo_texto | número | texto
    `),
  }),
  ...teste({
    entrada: '"texto sem fechar',
    erro: bloco(`
      testar.js
      1: "texto sem fechar
                          ^ 18
      Erro léxico:
        Erro léxico na posição 17
    `),
  }),
  ...teste({
    entrada: "`texto sem fechar",
    erro: bloco(`
      testar.js
      1: \`texto sem fechar
                          ^ 18
      Erro léxico:
        Erro léxico na posição 17
    `),
  }),
  ...teste({
    entrada: "/* texto sem fechar",
    erro: bloco(`
      testar.js
      1: /* texto sem fechar
                            ^ 20
      Erro léxico:
        Erro léxico na posição 19
    `),
  }),
]
