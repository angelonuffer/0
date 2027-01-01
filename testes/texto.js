import { bloco, teste } from "./comum.js"

export default [
  ...teste({ entrada: '"a" + "b"', valor: "ab", js: '"ab"' }),
  ...teste({ entrada: '"a" + 2', valor: "a2" }),
  ...teste({ entrada: '2 + "a"', valor: "2a" }),
  ...teste({ entrada: '"6" - 2', valor: 4 }),
  ...teste({
    entrada: '"a" - 2',
    valor: { operação: { operador: "-", esquerda: "a", direita: 2 } },
    js: '"a"-2',
  }),
  ...teste({
    entrada: '"a" + x',
    valor: { operação: { operador: "+", esquerda: "a", direita: { identificador: "x" } } },
    js: '"a"+x',
  }),
  ...teste({ entrada: '(x => x + 1 + 3) "a"', valor: "a13", js: '"a13"' }),
  ...teste({ entrada: 'x => x + 1 + 3', js: "(x)=>x+1+3" }),
  ...teste({ entrada: '!""', valor: 1 }),
  ...teste({ entrada: '!"a"', valor: 0 }),
  ...teste({ entrada: '"" && (1 0)', valor: "" }),
  ...teste({ entrada: '"a" || (1 0)', valor: "a" }),
  ...teste({
    entrada: '{} `ok`',
    símbolos: [
      { pontuação: '{' },
      { pontuação: '}' },
      { modelo_texto: '`ok`' },
    ],
  }),
  ...teste({
    entrada: bloco(`
      "abc"
    `),
    símbolos: [
      { texto: '"abc"' },
    ],
    árvore: {
      bloco: [
        { texto: '"abc"' },
      ],
    },
    valor: "abc",
    js: "\"abc\"",
  }),
  ...teste({
    entrada: bloco(`
      \`abc\`
    `),
    símbolos: [
      { modelo_texto: '`abc`' },
    ],
    árvore: {
      bloco: [
        { modelo_texto: '`abc`' },
      ],
    },
    valor: "abc",
    js: "\"abc\"",
  }),
  ...teste({
    entrada: bloco(`
      $ str = "abcdef"
      str
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'str' },
      { pontuação: '=' },
      { texto: '"abcdef"' },
      { identificador: 'str' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'str', valor: { texto: '"abcdef"' } } },
        { identificador: 'str' },
      ],
    },
    valor: "abcdef",
    js: "\"abcdef\"",
  }),
  ...teste({
    entrada: bloco(`
      $ a = "abcd"
      #a
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'a' },
      { pontuação: '=' },
      { texto: '"abcd"' },
      { pontuação: '#' },
      { identificador: 'a' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'a', valor: { texto: '"abcd"' } } },
        { operação: { operador: "#", direita: { identificador: 'a' } } },
      ],
    },
    valor: 4,
    js: "4",
  }),
  ...teste({
    entrada: bloco(`
      $ nome = "Alice"
      $ sobrenome = "Silva"
      \`\${nome} \${sobrenome}\`
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'nome' },
      { pontuação: '=' },
      { texto: '"Alice"' },
      { pontuação: '$' },
      { identificador: 'sobrenome' },
      { pontuação: '=' },
      { texto: '"Silva"' },
      { modelo_texto: '`${' },
      { identificador: 'nome' },
      { modelo_texto: '} ${' },
      { identificador: 'sobrenome' },
      { modelo_texto: '}`' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'nome', valor: { texto: '"Alice"' } } },
        { associação: { identificador: 'sobrenome', valor: { texto: '"Silva"' } } },
        { modelo_texto: [
          "",
          { identificador: 'nome' },
          " ",
          { identificador: 'sobrenome' },
          "",
        ] },
      ],
    },
    valor: "Alice Silva",
    js: "\"Alice Silva\"",
  }),
  ...teste({
    entrada: bloco(`
      $ x = "X"
      \`a\${ \`b\${x}c\` }d\`
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'x' },
      { pontuação: '=' },
      { texto: '"X"' },
      { modelo_texto: '`a${' },
      { modelo_texto: '`b${' },
      { identificador: 'x' },
      { modelo_texto: '}c`' },
      { modelo_texto: '}d`' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'x', valor: { texto: '"X"' } } },
        {
          modelo_texto: [
            "a",
            {
              modelo_texto: [
                "b",
                { identificador: "x" },
                "c",
              ],
            },
            "d",
          ],
        },
      ],
    },
    valor: "abXcd",
    js: "\"abXcd\"",
  }),
  ...teste({
    entrada: bloco(`
      $ str = "abcdef"
      str 5
    `),
    símbolos: [
      { pontuação: '$' },
      { identificador: 'str' },
      { pontuação: '=' },
      { texto: '"abcdef"' },
      { identificador: 'str' },
      { número: '5' },
    ],
    árvore: {
      bloco: [
        { associação: { identificador: 'str', valor: { texto: '"abcdef"' } } },
        { aplicação: { função: { identificador: 'str' }, argumento: { número: '5' } } },
      ],
    },
    valor: "f",
    js: "\"f\"",
  }),
]
