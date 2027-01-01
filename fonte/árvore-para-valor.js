const é_constante = valor => typeof valor === "number" || typeof valor === "boolean" || typeof valor === "string"
const é_condição_constante = valor =>
  typeof valor === "number"
  || typeof valor === "boolean"
  || typeof valor === "string"
  || Array.isArray(valor)
  || valor?.objeto !== undefined
  || valor?.função !== undefined

export const símbolo_do_carregador = Symbol("carregador de módulo")
export const símbolo_estado_recursão = Symbol("estado de recursão")
export const símbolo_limite_recursão = Symbol("limite de recursão")

const nomes_de_funções = new WeakMap()
const limite_padrão_de_recursão = 512

export class ErroDeExecução extends Error {}

const é_simbólico = valor => valor !== null
  && typeof valor === "object"
  && !Array.isArray(valor)
  && valor.objeto === undefined
  && valor.função === undefined

const descrever_valor = valor => {
  const tipo = valor === undefined ? "ausente"
    : valor === null ? "nulo"
      : Array.isArray(valor) ? "lista"
        : valor?.objeto !== undefined ? "objeto"
          : valor?.função !== undefined ? "função"
            : typeof valor === "number" ? "número"
              : typeof valor === "string" ? "texto"
                : typeof valor === "boolean" ? "booleano"
                  : typeof valor
  if (valor !== null && typeof valor === "object") return tipo
  return `${tipo} (${JSON.stringify(valor) ?? String(valor)})`
}

const transformar_parcialmente = (árvore, ambiente) => {
  try {
    return transformar(árvore, ambiente)
  } catch (erro) {
    if (erro instanceof ErroDeExecução) return árvore
    throw erro
  }
}

const registrar_nome_da_função = (valor, nome) => {
  if (valor?.função !== undefined) nomes_de_funções.set(valor, nome)
  return valor
}

const criar_estado_de_recursão = ambiente => {
  const escopo = ambiente instanceof Map ? new Map(ambiente) : new Map()
  if (!escopo.has(símbolo_estado_recursão)) {
    const limite = escopo.get(símbolo_limite_recursão)
    escopo.set(símbolo_estado_recursão, {
      profundidade: 0,
      limite: Number.isInteger(limite) && limite > 0
        ? limite
        : limite_padrão_de_recursão,
    })
  }
  return escopo
}

const nomes_do_parâmetro = padrão => {
  if (typeof padrão === "string") return [padrão]
  if (padrão?.objeto !== undefined) {
    return [
      ...Object.values(padrão.objeto).flatMap(nomes_do_parâmetro),
      ...(padrão.resto !== undefined ? [padrão.resto] : []),
    ]
  }
  if (padrão?.lista !== undefined) {
    return [
      ...padrão.lista.flatMap(nomes_do_parâmetro),
      ...(padrão.resto !== undefined ? [padrão.resto] : []),
    ]
  }
  return []
}

const criar_escopo_do_parâmetro = (padrão, argumento, escopo) => {
  if (typeof padrão === "string") {
    escopo.set(padrão, {
      avaliada: true,
      valor: argumento,
    })
    return true
  }
  if (é_simbólico(argumento)) return false
  if (padrão?.objeto !== undefined) {
    if (argumento?.objeto === undefined) {
      throw new ErroDeExecução(`Parâmetro espera objeto, recebeu ${descrever_valor(argumento)}. Padrão: ${JSON.stringify(padrão)}`)
    }
    if (argumento.membros !== undefined) return false
    for (const [chave, padrão_da_chave] of Object.entries(padrão.objeto)) {
      if (!Object.hasOwn(argumento.objeto, chave)) {
        throw new ErroDeExecução(`Parâmetro ausente: chave ${JSON.stringify(chave)} em objeto. Padrão: ${JSON.stringify(padrão)}`)
      }
      if (!criar_escopo_do_parâmetro(
        padrão_da_chave,
        argumento.objeto[chave],
        escopo,
      )) return false
    }
    if (padrão.resto !== undefined) {
      const propriedades_restantes = Object.fromEntries(
        Object.entries(argumento.objeto)
          .filter(([chave]) => !Object.hasOwn(padrão.objeto, chave)),
      )
      escopo.set(padrão.resto, {
        avaliada: true,
        valor: { objeto: propriedades_restantes },
      })
    }
    return true
  }
  if (padrão?.lista !== undefined) {
    if (!Array.isArray(argumento)) {
      throw new ErroDeExecução(`Parâmetro espera lista, recebeu ${descrever_valor(argumento)}. Padrão: ${JSON.stringify(padrão)}`)
    }
    for (const [índice, padrão_do_elemento] of padrão.lista.entries()) {
      if (índice >= argumento.length || !Object.hasOwn(argumento, índice)) {
        throw new ErroDeExecução(`Parâmetro ausente: índice ${índice} em lista. Padrão: ${JSON.stringify(padrão)}`)
      }
      if (!criar_escopo_do_parâmetro(
        padrão_do_elemento,
        argumento[índice],
        escopo,
      )) return false
    }
    if (padrão.resto !== undefined) {
      escopo.set(padrão.resto, {
        avaliada: true,
        valor: argumento.slice(padrão.lista.length),
      })
    }
    return true
  }
  return false
}

const valor_literal = (árvore, ambiente) => {
  if (árvore.texto !== undefined) return árvore.texto.slice(1, -1)
  if (Array.isArray(árvore.modelo_texto)) {
    return árvore.modelo_texto.reduce((resultado, item) => {
      if (typeof item === "string") return resultado + item
      const valor = transformar(item, ambiente)
      return resultado + String(valor)
    }, "")
  }
  if (árvore.modelo_texto !== undefined) return árvore.modelo_texto.slice(1, -1)
  if (árvore.número !== undefined) {
    const número = Number(árvore.número)
    return Number.isNaN(número) ? árvore : número
  }
  if (árvore.booleano !== undefined) return árvore.booleano
  return árvore
}

const transformar = (árvore, ambiente = new Map(), permitir_chave_ausente = false) => {
  if (Array.isArray(árvore)) return árvore.map(item => transformar(item, ambiente))
  if (árvore === null || typeof árvore !== "object") return árvore

  if (árvore.módulo !== undefined) {
    const texto = árvore.módulo.slice(1, -1)
    const carregar = ambiente.get(símbolo_do_carregador)
    return carregar ? carregar(texto) : árvore
  }

  if (árvore.identificador !== undefined) {
    const associação = ambiente.get(árvore.identificador)
    if (!associação) return árvore
    if (associação.avaliando) {
      if (associação.expressão?.função !== undefined) return árvore
      throw new Error(`Recursão infinita na associação "${árvore.identificador}"`)
    }
    if (associação.avaliada) return associação.valor
    associação.avaliando = true
    try {
      associação.valor = associação.avaliar
        ? associação.avaliar()
        : transformar(associação.expressão, ambiente)
      associação.avaliada = true
      return registrar_nome_da_função(associação.valor, árvore.identificador)
    } finally {
      associação.avaliando = false
    }
  }

  if (árvore.função !== undefined) {
    const ambiente_da_função = new Map(ambiente)
    for (const nome of nomes_do_parâmetro(árvore.função.parâmetro)) {
      ambiente_da_função.delete(nome)
    }
    return {
      função: {
        ...árvore.função,
        corpo: transformar_parcialmente(árvore.função.corpo, ambiente_da_função),
        ambiente,
      },
    }
  }

  if (árvore.membros !== undefined) {
    const membros = árvore.membros.map(membro => membro.espalhamento !== undefined
      ? { espalhamento: transformar(membro.espalhamento, ambiente) }
      : [membro[0], transformar(membro[1], ambiente)])
    const entradas = []
    let diferido = false

    for (const membro of membros) {
      if (membro.espalhamento === undefined) {
        entradas.push(membro)
        continue
      }

      const fonte = membro.espalhamento
      if (fonte && typeof fonte === "object" && !Array.isArray(fonte)) {
        if (fonte.membros !== undefined) {
          diferido = true
          continue
        }
        if (fonte.objeto !== undefined) {
          entradas.push(...Object.entries(fonte.objeto))
          continue
        }
        if (["identificador", "aplicação", "operação", "bloco", "lista"].some(
          tipo => fonte[tipo] !== undefined,
        )) {
          diferido = true
          continue
        }
      }
      if (fonte != null) entradas.push(...Object.entries(fonte))
    }

    const objeto = Object.fromEntries(entradas)
    return diferido
      ? { objeto, membros }
      : { objeto }
  }

  if (árvore.lista !== undefined) {
    const itens = árvore.lista.map(item => item.espalhamento !== undefined
      ? { espalhamento: transformar(item.espalhamento, ambiente) }
      : transformar(item, ambiente))
    if (itens.some(item => item?.espalhamento !== undefined && é_simbólico(item.espalhamento))) {
      return { lista: itens }
    }
    return itens.flatMap(item => item?.espalhamento !== undefined
      ? [...item.espalhamento]
      : [item])
  }

  if (árvore.bloco) {
    const escopo = new Map(ambiente)
    for (const instrução of árvore.bloco) {
      if (!instrução.associação) continue
      const { identificador, valor } = instrução.associação
      escopo.set(identificador, {
        expressão: valor,
        avaliando: false,
        avaliada: false,
      })
    }

    const guardas = árvore.bloco.filter(instrução => instrução.guarda !== undefined)
    const última = árvore.bloco.at(-1)
    if (árvore.bloco.length === 0
      || última?.associação !== undefined
      || última?.guarda !== undefined) {
      throw new Error("O bloco não possui uma expressão final")
    }
    if (guardas.length > 0) {
      const alternativa = última?.guarda
        ? undefined
        : última?.associação
          ? undefined
          : última
      for (const [índice, instrução] of guardas.entries()) {
        if (instrução.guarda.condição === undefined) {
          return transformar(instrução.guarda.corpo, escopo)
        }
        const condição = transformar(instrução.guarda.condição, escopo)
        if (condição !== null && typeof condição === "object"
          && !Array.isArray(condição)
          && condição.objeto === undefined
          && condição.função === undefined) {
          return {
            bloco: [
              ...guardas.slice(índice).map(({ guarda }) => ({
                guarda: {
                  ...(guarda.condição === undefined
                    ? {}
                    : { condição: transformar_parcialmente(guarda.condição, escopo) }),
                  corpo: transformar_parcialmente(guarda.corpo, escopo),
                },
              })),
              ...(alternativa ? [alternativa] : []),
            ],
          }
        }
        if (condição) return transformar(instrução.guarda.corpo, escopo)
      }
      return alternativa ? transformar(alternativa, escopo) : undefined
    }

    return última?.associação ? undefined : transformar(última, escopo)
  }

  if (árvore.aplicação) {
    const função = transformar(árvore.aplicação.função, ambiente)
    const argumento = transformar(árvore.aplicação.argumento, ambiente)
    if (árvore_para_intrínseca(função)) {
      const { intrínseca, argumentos } = função
      const recebidos = [...argumentos, argumento]
      const aridade = { definir: 3, remover: 2, mesclar: 2, buscar: 3, mapear: 2 }[intrínseca]
      if (recebidos.length < aridade) return { intrínseca, argumentos: recebidos }
      const resultado = aplicar_intrínseca(intrínseca, recebidos, ambiente)
      return resultado === indefinido_simbólico
        ? { aplicação: { função, argumento } }
        : resultado
    }
    if (função?.função?.parâmetro !== undefined) {
      const estado = ambiente.get(símbolo_estado_recursão)
        ?? função.função.ambiente?.get?.(símbolo_estado_recursão)
      if (estado) {
        estado.profundidade += 1
        if (estado.profundidade > estado.limite) {
          const nome = nomes_de_funções.get(função) ?? "anônima"
          estado.profundidade -= 1
          throw new Error(
            `Recursão excedeu o limite de ${estado.limite} aplicações na função "${nome}"`,
          )
        }
      }
      try {
        const escopo = criar_estado_de_recursão(função.função.ambiente)
        if (!criar_escopo_do_parâmetro(função.função.parâmetro, argumento, escopo)) {
          return { ...árvore, aplicação: { função, argumento } }
        }
        if (estado) escopo.set(símbolo_estado_recursão, estado)
        return transformar(função.função.corpo, escopo)
      } finally {
        if (estado) estado.profundidade -= 1
      }
    }
    if (função?.objeto !== undefined) {
      if (é_simbólico(argumento)) {
        return { ...árvore, aplicação: { função, argumento } }
      }
      if (typeof argumento !== "string") {
        throw new ErroDeExecução(`Chave inválida para objeto: ${descrever_valor(argumento)}. AST: ${JSON.stringify(árvore)}`)
      }
      if (função.membros !== undefined) return { ...árvore, aplicação: { função, argumento } }
      if (!Object.hasOwn(função.objeto, argumento)) {
        if (permitir_chave_ausente) return undefined
        throw new ErroDeExecução(`Chave inexistente em objeto: ${descrever_valor(argumento)}. AST: ${JSON.stringify(árvore)}`)
      }
      return função.objeto[argumento]
    }
    if ((typeof função === "string" || Array.isArray(função))
      && argumento?.fatia !== undefined) {
      const início = argumento.fatia.início === undefined
        ? 0
        : transformar(argumento.fatia.início, ambiente)
      const fim = argumento.fatia.fim === undefined
        ? undefined
        : transformar(argumento.fatia.fim, ambiente)
      if (é_simbólico(início) || é_simbólico(fim)) {
        return { ...árvore, aplicação: { função, argumento: { fatia: { início, fim } } } }
      }
      return função.slice(início, fim)
    }
    if (typeof função === "string" || Array.isArray(função)) {
      if (é_simbólico(argumento)) return { ...árvore, aplicação: { função, argumento } }
      const tipo = Array.isArray(função) ? "lista" : "texto"
      if (!Number.isInteger(argumento) || argumento < 0) {
        throw new ErroDeExecução(`Índice inválido para ${tipo}: ${descrever_valor(argumento)}. AST: ${JSON.stringify(árvore)}`)
      }
      if (argumento >= função.length) {
        throw new ErroDeExecução(`Índice fora dos limites para ${tipo}: ${descrever_valor(argumento)}. AST: ${JSON.stringify(árvore)}`)
      }
      return função[argumento]
    }
    if (!é_simbólico(função)) {
      throw new ErroDeExecução(`Aplicação de valor não aplicável: ${descrever_valor(função)}. AST: ${JSON.stringify(árvore)}`)
    }
    return { ...árvore, aplicação: { função, argumento } }
  }

  if (árvore.ternário) {
    const condição = transformar(árvore.ternário.condição, ambiente)
    if (!é_condição_constante(condição)) {
      return {
        ternário: {
          condição,
          verdadeiro: árvore.ternário.verdadeiro,
          falso: árvore.ternário.falso,
        },
      }
    }
    return transformar(
      condição ? árvore.ternário.verdadeiro : árvore.ternário.falso,
      ambiente,
    )
  }

  if (árvore.operação) {
    const operação = árvore.operação
    if (operação.esquerda === undefined) {
      const direita = transformar(operação.direita, ambiente)
      const resultado = { ...árvore, operação: { ...operação, direita } }
      if (operação.operador === "!" && é_constante(direita)) return Number(!direita)
      if (operação.operador === "#" && (typeof direita === "string" || Array.isArray(direita))) {
        return direita.length
      }
      return resultado
    }

    const esquerda = transformar(operação.esquerda, ambiente, operação.operador === "??")
    if (operação.operador === "??") {
      if (esquerda == null || é_condição_constante(esquerda)) {
        return esquerda || transformar(operação.direita, ambiente)
      }
      return { ...árvore, operação: { ...operação, esquerda } }
    }
    if (!é_constante(esquerda)) {
      const direita = transformar(operação.direita, ambiente)
      return {
        ...árvore,
        operação: {
          ...operação,
          esquerda,
          direita,
        },
      }
    }
    if (operação.operador === "&&" && !esquerda) return esquerda
    if (operação.operador === "||" && esquerda) return esquerda

    const direita = transformar(operação.direita, ambiente)
    if (!é_constante(direita)) {
      return {
        ...árvore,
        operação: { ...operação, esquerda, direita },
      }
    }

    let valor
    switch (operação.operador) {
      case "+": valor = esquerda + direita; break
      case "-": valor = esquerda - direita; break
      case "*": valor = esquerda * direita; break
      case "/": valor = esquerda / direita; break
      case "%": valor = esquerda % direita; break
      case "**": valor = esquerda ** direita; break
      case ">": valor = esquerda > direita; break
      case ">=": valor = esquerda >= direita; break
      case "<": valor = esquerda < direita; break
      case "<=": valor = esquerda <= direita; break
      case "==": valor = esquerda == direita; break
      case "!=": valor = esquerda != direita; break
      case "===": valor = esquerda === direita; break
      case "!==": valor = esquerda !== direita; break
      case "&&": valor = esquerda && direita; break
      case "||": valor = esquerda || direita; break
      default: return {
        ...árvore,
        operação: { ...operação, esquerda, direita },
      }
    }

    if (typeof valor === "number" && !Number.isFinite(valor)) {
      return {
        ...árvore,
        operação: { ...operação, esquerda, direita },
      }
    }
    if (typeof valor === "boolean") return Number(valor)
    return valor
  }

  const { agrupado, ...resto } = árvore
  const literal = valor_literal(resto, ambiente)
  if (literal !== resto) return literal

  return Object.fromEntries(
    Object.entries(árvore).map(([chave, valor]) => [chave, transformar(valor, ambiente)]),
  )
}

const indefinido_simbólico = Symbol("operação simbólica")
const árvore_para_intrínseca = valor => typeof valor?.intrínseca === "string"
  && Array.isArray(valor.argumentos)

const aplicar_intrínseca = (nome, argumentos, ambiente) => {
  const [primeiro, segundo, terceiro] = argumentos
  const objeto_incompleto = valor => valor?.objeto !== undefined && valor.membros !== undefined
  const exigir_objeto = valor => {
    if (valor?.objeto === undefined) throw new ErroDeExecução(`Operação ${nome} espera objeto: ${descrever_valor(valor)}`)
  }
  const exigir_chave = valor => {
    if (typeof valor !== "string") throw new ErroDeExecução(`Operação ${nome} espera chave textual: ${descrever_valor(valor)}`)
  }

  if (nome === "definir" || nome === "remover") {
    const objeto = nome === "definir" ? terceiro : segundo
    if (é_simbólico(primeiro) || é_simbólico(objeto) || objeto_incompleto(objeto)) return indefinido_simbólico
    exigir_chave(primeiro)
    exigir_objeto(objeto)
    const entradas = nome === "definir"
      ? [...Object.entries(objeto.objeto), [primeiro, segundo]]
      : Object.entries(objeto.objeto).filter(([chave]) => chave !== primeiro)
    return { objeto: Object.fromEntries(entradas) }
  }
  if (nome === "mesclar") {
    if (é_simbólico(primeiro) || é_simbólico(segundo) || objeto_incompleto(primeiro) || objeto_incompleto(segundo)) return indefinido_simbólico
    exigir_objeto(primeiro)
    exigir_objeto(segundo)
    return { objeto: Object.fromEntries([...Object.entries(primeiro.objeto), ...Object.entries(segundo.objeto)]) }
  }
  if (nome === "buscar") {
    if (é_simbólico(primeiro) || é_simbólico(terceiro) || objeto_incompleto(terceiro)) return indefinido_simbólico
    if (Array.isArray(terceiro)) {
      if (!Number.isInteger(primeiro) || primeiro < 0) throw new ErroDeExecução(`Operação buscar espera índice inteiro não negativo: ${descrever_valor(primeiro)}`)
      return Object.hasOwn(terceiro, primeiro) ? terceiro[primeiro] : segundo
    }
    exigir_objeto(terceiro)
    exigir_chave(primeiro)
    return Object.hasOwn(terceiro.objeto, primeiro) ? terceiro.objeto[primeiro] : segundo
  }
  if (nome === "mapear") {
    if ((é_simbólico(primeiro) && !árvore_para_intrínseca(primeiro)) || é_simbólico(segundo)) return indefinido_simbólico
    if (!Array.isArray(segundo)) throw new ErroDeExecução(`Operação mapear espera lista: ${descrever_valor(segundo)}`)
    if (primeiro?.função === undefined && !árvore_para_intrínseca(primeiro)) throw new ErroDeExecução(`Operação mapear espera função: ${descrever_valor(primeiro)}`)
    return segundo.map(item => primeiro?.função !== undefined
      ? aplicar_função(primeiro, item)
      : transformar({ aplicação: { função: primeiro, argumento: item } }, ambiente))
  }
}

export const árvore_para_valor = (árvore, ambiente = new Map()) =>
  transformar(árvore, criar_estado_de_recursão(ambiente))

export const aplicar_função = (função, argumento) => {
  if (função?.função?.parâmetro === undefined) {
    throw new ErroDeExecução(`A expressão final do módulo não é uma função: ${descrever_valor(função)}`)
  }

  const escopo = criar_estado_de_recursão(função.função.ambiente)
  const estado = escopo.get(símbolo_estado_recursão)
  estado.profundidade += 1
  if (estado.profundidade > estado.limite) {
    const nome = nomes_de_funções.get(função) ?? "anônima"
    estado.profundidade -= 1
    throw new Error(
      `Recursão excedeu o limite de ${estado.limite} aplicações na função "${nome}"`,
    )
  }
  try {
    if (!criar_escopo_do_parâmetro(função.função.parâmetro, argumento, escopo)) {
      return { aplicação: { função, argumento } }
    }
    return transformar(função.função.corpo, escopo)
  } finally {
    estado.profundidade -= 1
  }
}
