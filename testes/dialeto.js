import { alternativa, direita, esquerda, então, exigir_fim_da_entrada, falha, item, lista, mapear, mesma_linha, observar, opcional, posição, prever, repetição, senão, sequência, sucesso, símbolo, tipo, validar, validar_com_posição } from "../fonte/dialeto.js"

export default [
  {
    função: posição,
    argumento: { entrada: ["a"], posição: 1 },
    retorno_esperado: { valor: 1, posição: 1 },
  },
  {
    função: sucesso("valor"),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { valor: "valor", posição: 2 },
  },
  {
    função: falha("erro"),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { erro: "erro", posição: 2 },
  },
  {
    função: então(item, valor => então(posição, índice => sucesso([valor, índice]))),
    argumento: { entrada: ["a", "b"], posição: 1 },
    retorno_esperado: { valor: ["b", 2], posição: 2 },
  },
  {
    função: então(
      falha("erro"),
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { erro: "erro", posição: 2 },
  },
  {
    função: senão(
      item,
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "a", posição: 1 },
  },
  {
    função: senão(
      ({ posição }) => ({ erro: "erro", posição: posição + 1 }),
      erro => então(posição, índice => sucesso([erro, índice]))
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: ["erro", 1], posição: 1 },
  },
  {
    função: senão(
      então(item, () => falha("erro")),
      () => item,
    ),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: "b", posição: 2 },
  },
  {
    função: prever(
      mapear(observar(0), () => true),
      item,
      () => { throw new Error("não deve executar") },
    ),
    argumento: { entrada: ["ignorado", "a", "b"], posição: 1 },
    retorno_esperado: { valor: "a", posição: 2 },
  },
  {
    função: prever(
      mapear(observar(0), () => false),
      () => { throw new Error("não deve executar") },
      item,
    ),
    argumento: { entrada: ["ignorado", "a", "b"], posição: 1 },
    retorno_esperado: { valor: "a", posição: 2 },
  },
  {
    função: prever(
      falha("condição"),
      () => { throw new Error("não deve executar") },
      item,
    ),
    argumento: { entrada: ["ignorado", "a", "b"], posição: 1 },
    retorno_esperado: { valor: "a", posição: 2 },
  },
  {
    função: prever(sucesso(true), falha("ramo positivo"), sucesso("negativo")),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { erro: "ramo positivo", posição: 2 },
  },
  {
    função: prever(
      mapear(observar(0), () => false),
      sucesso("positivo"),
      falha("ramo negativo"),
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "ramo negativo", posição: 0 },
  },
  {
    função: prever(mapear(item, () => true), item, falha("negativo")),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: "b", posição: 2 },
  },
  {
    função: prever(mapear(item, () => false), falha("positivo"), item),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: "b", posição: 2 },
  },
  {
    função: prever(então(item, () => falha("condição")), falha("positivo"), item),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: "b", posição: 2 },
  },
  {
    função: alternativa(),
    argumento: { entrada: [], posição: 3 },
    retorno_esperado: { erro: "alternativa", posição: 3 },
  },
  {
    função: alternativa(
      ({ posição }) => ({ valor: "sucesso", posição: posição + 1 }),
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "sucesso", posição: 1 },
  },
  {
    função: alternativa(
      ({ posição }) => ({ erro: "primeira falha", posição }),
      () => ({ valor: "segunda", posição: 0 })
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { valor: "segunda", posição: 0 },
  },
  {
    função: alternativa(
      ({ posição }) => ({ erro: "falha consumida", posição: posição + 2 }),
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "falha consumida", posição: 2 },
  },
  {
    função: alternativa(
      ({ posição }) => ({ erro: "zebra", posição }),
      ({ posição }) => ({ erro: "árvore", posição })
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { erro: "árvore | zebra", posição: 0 },
  },
  {
    função: alternativa(
      ({ posição }) => ({ erro: "menos avançada", posição }),
      ({ posição }) => ({ erro: "mais avançada", posição: posição + 3 })
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { erro: "mais avançada", posição: 3 },
  },
  {
    função: opcional(
      ({ posição }) => ({ valor: "sucesso", posição: posição + 2 }),
      "padrão"
    ),
    argumento: { entrada: ["a", "b"], posição: 1 },
    retorno_esperado: { valor: "sucesso", posição: 3 },
  },
  {
    função: opcional(
      ({ posição }) => ({ erro: "falha", posição }),
      "padrão"
    ),
    argumento: { entrada: ["a"], posição: 1 },
    retorno_esperado: { valor: "padrão", posição: 1 },
  },
  {
    função: opcional(
      ({ posição }) => ({ erro: "falha consumida", posição: posição + 2 }),
      "padrão"
    ),
    argumento: { entrada: ["a", "b"], posição: 1 },
    retorno_esperado: { erro: "falha consumida", posição: 3 },
  },
  {
    função: opcional(
      ({ posição }) => ({ erro: "falha", posição })
    ),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { valor: undefined, posição: 2 },
  },
  {
    função: item,
    argumento: { entrada: ["a", "b"], posição: 2 },
    retorno_esperado: { valor: undefined, posição: 3 },
  },
  {
    função: item,
    argumento: { entrada: ["a", "b"], posição: 5 },
    retorno_esperado: { valor: undefined, posição: 6 },
  },
  {
    função: item,
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "a", posição: 1 },
  },
  {
    função: exigir_fim_da_entrada(item),
    argumento: { entrada: ["a", { tipo: "fim" }], posição: 0 },
    retorno_esperado: { valor: "a", posição: 1 },
  },
  {
    função: exigir_fim_da_entrada(item),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "fim da entrada", posição: 1 },
  },
  {
    função: exigir_fim_da_entrada(item),
    argumento: { entrada: ["a", { tipo: "número" }, { tipo: "fim" }], posição: 0 },
    retorno_esperado: { erro: "fim da entrada", posição: 1 },
  },
  {
    função: lista(prever(mapear(observar(0), valor => valor !== undefined), item, falha("fim"))),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: ["a", "b"], posição: 2 },
  },
  {
    função: lista(prever(mapear(observar(0), valor => valor !== undefined), item, falha("fim"))),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { valor: [], posição: 0 },
  },
  {
    função: () => {
      const resultado = lista(prever(
        mapear(observar(0), valor => valor !== undefined),
        item,
        falha("fim"),
      ))({ entrada: "a".repeat(10000), posição: 0 })
      return { quantidade: resultado.valor.length, posição: resultado.posição }
    },
    retorno_esperado: { quantidade: 10000, posição: 10000 },
  },
  {
    função: lista(
      ({ posição }) => ({ valor: "sem avanço", posição }),
    ),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { valor: [], posição: 2 },
  },
  {
    função: lista(
      ({ posição }) => ({ erro: "falha consumida", posição: posição + 1 }),
    ),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { erro: "falha consumida", posição: 3 },
  },
  {
    função: símbolo("+"),
    argumento: {
      entrada: [{ valor: "+" }, { valor: "a" }],
      posição: 0,
    },
    retorno_esperado: { valor: { valor: "+" }, posição: 1 },
  },
  {
    função: símbolo("+"),
    argumento: {
      entrada: [{ valor: "-" }],
      posição: 0,
    },
    retorno_esperado: { erro: '"+"', posição: 0 },
  },
  {
    função: símbolo("+"),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { erro: '"+"', posição: 0 },
  },
  {
    função: símbolo('"aspas"'),
    argumento: {
      entrada: [{ valor: "outro" }],
      posição: 0,
    },
    retorno_esperado: { erro: '"\\"aspas\\""', posição: 0 },
  },
  {
    função: mapear(
      item,
      valor => valor.toUpperCase()
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "A", posição: 1 },
  },
  {
    função: mapear(
      item,
      valor => valor.length
    ),
    argumento: { entrada: ["abc"], posição: 0 },
    retorno_esperado: { valor: 3, posição: 1 },
  },
  {
    função: mapear(
      item,
      () => "não transformado"
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { valor: "não transformado", posição: 1 },
  },
  {
    função: mapear(
      ({ posição }) => ({ erro: "falha", posição: posição + 2 }),
      () => "não transformado"
    ),
    argumento: { entrada: [], posição: 3 },
    retorno_esperado: { erro: "falha", posição: 5 },
  },
  {
    função: validar(item, valor => valor === "a", "valor inválido"),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "a", posição: 1 },
  },
  {
    função: validar(item, valor => valor === "a", "valor inválido"),
    argumento: { entrada: ["b"], posição: 0 },
    retorno_esperado: { erro: "valor inválido", posição: 1 },
  },
  {
    função: validar(
      falha("falha original"),
      () => { throw new Error("não deve executar") },
      "valor inválido",
    ),
    argumento: { entrada: [], posição: 2 },
    retorno_esperado: { erro: "falha original", posição: 2 },
  },
  {
    função: validar_com_posição(
      item,
      (valor, posição_final) => valor === "a" && posição_final === 1,
      "valor inválido",
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { valor: "a", posição: 1 },
  },
  {
    função: validar_com_posição(
      item,
      (valor, posição_final) => valor === "b" && posição_final === 1,
      "valor inválido",
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "valor inválido", posição: 1 },
  },
  {
    função: sequência(),
    argumento: { entrada: ["a"], posição: 1 },
    retorno_esperado: { valor: [], posição: 1 },
  },
  {
    função: () => {
      const analisador = sequência()
      analisador({ entrada: [], posição: 0 }).valor.push("alterado")
      return analisador({ entrada: [], posição: 0 })
    },
    retorno_esperado: { valor: [], posição: 0 },
  },
  {
    função: sequência(item, item, item),
    argumento: { entrada: ["ignorado", "a", "b", "c"], posição: 1 },
    retorno_esperado: { valor: ["a", "b", "c"], posição: 4 },
  },
  {
    função: sequência(
      ({ posição }) => ({ erro: "primeira falha", posição: posição + 2 }),
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: ["a"], posição: 1 },
    retorno_esperado: { erro: "primeira falha", posição: 3 },
  },
  {
    função: sequência(
      item,
      ({ posição }) => ({ erro: "falha posterior", posição: posição + 2 }),
      () => { throw new Error("não deve executar") }
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "falha posterior", posição: 3 },
  },
  {
    função: esquerda(item, item),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: "a", posição: 2 },
  },
  {
    função: esquerda(
      ({ posição }) => ({ erro: "falha esquerda", posição: posição + 2 }),
      item
    ),
    argumento: { entrada: ["a"], posição: 3 },
    retorno_esperado: { erro: "falha esquerda", posição: 5 },
  },
  {
    função: esquerda(
      item,
      ({ posição }) => ({ erro: "falha direita", posição: posição + 2 })
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "falha direita", posição: 3 },
  },
  {
    função: direita(item, item),
    argumento: { entrada: ["a", "b"], posição: 0 },
    retorno_esperado: { valor: "b", posição: 2 },
  },
  {
    função: direita(
      ({ posição }) => ({ erro: "falha esquerda", posição: posição + 2 }),
      item
    ),
    argumento: { entrada: ["a"], posição: 3 },
    retorno_esperado: { erro: "falha esquerda", posição: 5 },
  },
  {
    função: direita(
      item,
      ({ posição }) => ({ erro: "falha direita", posição: posição + 2 })
    ),
    argumento: { entrada: ["a"], posição: 0 },
    retorno_esperado: { erro: "falha direita", posição: 3 },
  },
  {
    função: tipo("número"),
    argumento: {
      entrada: [{ tipo: "número", valor: "42" }],
      posição: 0,
    },
    retorno_esperado: { valor: { número: "42" }, posição: 1 },
  },
  {
    função: tipo("texto"),
    argumento: {
      entrada: [{ tipo: "número", valor: "42" }],
      posição: 0,
    },
    retorno_esperado: { erro: "texto", posição: 0 },
  },
  {
    função: tipo("identificador"),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { erro: "identificador", posição: 0 },
  },
  {
    função: tipo("operador"),
    argumento: {
      entrada: [{ tipo: "operador", valor: "=>" }],
      posição: 0,
    },
    retorno_esperado: { valor: { operador: "=>" }, posição: 1 },
  },
  {
    função: repetição(
      ({ posição }) => ({ valor: "item", posição }),
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { valor: ["item"], posição: 0 },
  },
  {
    função: repetição(
      ({ posição }) => posição === 0
        ? { valor: "primeiro", posição: 1 }
        : { valor: "sem avanço", posição },
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { valor: ["primeiro", "sem avanço"], posição: 1 },
  },
  {
    função: repetição(
      ({ posição }) => posição === 0
        ? { valor: "item", posição: 1 }
        : { erro: "fim", posição },
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { valor: ["item"], posição: 1 },
  },
  {
    função: repetição(
      ({ posição }) => posição === 0
        ? { valor: "item", posição: 1 }
        : { erro: "falha consumida", posição: posição + 1 },
    ),
    argumento: { entrada: [], posição: 0 },
    retorno_esperado: { erro: "falha consumida", posição: 2 },
  },
  {
    função: observar(-1),
    argumento: {
      entrada: [{ valor: "a" }, { valor: "b" }],
      posição: 1,
    },
    retorno_esperado: { valor: { valor: "a" }, posição: 1 },
  },
  {
    função: observar(0),
    argumento: {
      entrada: [{ valor: "a" }, { valor: "b" }],
      posição: 1,
    },
    retorno_esperado: { valor: { valor: "b" }, posição: 1 },
  },
  {
    função: mesma_linha(item),
    argumento: {
      entrada: [
        { valor: "a", linha: 1 },
        { valor: "b", linha: 1 },
      ],
      posição: 1,
    },
    retorno_esperado: { valor: { valor: "b", linha: 1 }, posição: 2 },
  },
  {
    função: mesma_linha(item),
    argumento: {
      entrada: [
        { valor: "a", linha: 1 },
        { valor: "b", linha: 2 },
      ],
      posição: 1,
    },
    retorno_esperado: { erro: "mesma linha", posição: 1 },
  },
  {
    função: mesma_linha(item),
    argumento: {
      entrada: [
        { valor: "a", linha: 1 },
        { valor: "}", linha: 1, modelo_texto: "} texto" },
      ],
      posição: 1,
    },
    retorno_esperado: { erro: "mesma linha", posição: 1 },
  },
]
