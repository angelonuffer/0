const é_constante = valor => typeof valor === "number" || typeof valor === "boolean"
const é_condição_constante = valor =>
  typeof valor === "number"
  || typeof valor === "boolean"
  || typeof valor === "string"
  || Array.isArray(valor)
  || valor?.objeto !== undefined
  || valor?.função !== undefined

export const símbolo_do_carregador = Symbol("carregador de módulo")

const nomes_do_parâmetro = padrão => {
  if (typeof padrão === "string") return [padrão]
  if (padrão?.objeto !== undefined) {
    return Object.values(padrão.objeto).flatMap(nomes_do_parâmetro)
  }
  return []
}

const criar_escopo_do_parâmetro = (padrão, argumento, escopo) => {
  if (typeof padrão === "string") {
    escopo.set(padrão, {
      avaliada: true,
      valor: argumento,
    })
    return
  }
  if (padrão?.objeto !== undefined && argumento?.objeto !== undefined) {
    for (const [chave, padrão_da_chave] of Object.entries(padrão.objeto)) {
      criar_escopo_do_parâmetro(
        padrão_da_chave,
        argumento.objeto[chave],
        escopo,
      )
    }
  }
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

const transformar = (árvore, ambiente = new Map()) => {
  if (Array.isArray(árvore)) return árvore.map(item => transformar(item, ambiente))
  if (árvore === null || typeof árvore !== "object") return árvore

  if (árvore.módulo !== undefined) {
    const texto = árvore.módulo.slice(1, -1)
    const carregar = ambiente.get(símbolo_do_carregador)
    return carregar ? carregar(texto) : árvore
  }

  if (árvore.identificador !== undefined) {
    const associação = ambiente.get(árvore.identificador)
    if (!associação || associação.avaliando) return árvore
    if (associação.avaliada) return associação.valor
    associação.avaliando = true
    try {
      associação.valor = associação.avaliar
        ? associação.avaliar()
        : transformar(associação.expressão, ambiente)
      associação.avaliada = true
      return associação.valor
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
        corpo: transformar(árvore.função.corpo, ambiente_da_função),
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
    return árvore.lista.flatMap(item => item.espalhamento !== undefined
      ? [...transformar(item.espalhamento, ambiente)]
      : [transformar(item, ambiente)])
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
                    : { condição: transformar(guarda.condição, escopo) }),
                  corpo: transformar(guarda.corpo, escopo),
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
    if (função?.função?.parâmetro !== undefined) {
      const escopo = new Map(função.função.ambiente)
      criar_escopo_do_parâmetro(função.função.parâmetro, argumento, escopo)
      return transformar(função.função.corpo, escopo)
    }
    if (função?.objeto !== undefined && typeof argumento === "string") {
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
      return função.slice(início, fim)
    }
    if ((typeof função === "string" || Array.isArray(função)) && typeof argumento === "number") {
      return função[argumento]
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

    const esquerda = transformar(operação.esquerda, ambiente)
    if (!é_constante(esquerda)) {
      const direita = transformar(operação.direita, ambiente)
      const soma_de_constantes = esquerda?.operação?.operador === "+"
        && operação.operador === "+"
        && typeof esquerda.operação.direita === "number"
        && typeof direita === "number"
        ? esquerda.operação.direita + direita
        : undefined
      if (Number.isFinite(soma_de_constantes)) {
        return {
          ...árvore,
          operação: {
            ...operação,
            esquerda: esquerda.operação.esquerda,
            direita: soma_de_constantes,
          },
        }
      }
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

export const árvore_para_valor = (árvore, ambiente = new Map()) => transformar(árvore, ambiente)

export const aplicar_função = (função, argumento) => {
  if (função?.função?.parâmetro === undefined) {
    throw new Error("A expressão final do módulo não é uma função")
  }

  const escopo = new Map(função.função.ambiente)
  criar_escopo_do_parâmetro(função.função.parâmetro, argumento, escopo)
  return transformar(função.função.corpo, escopo)
}
