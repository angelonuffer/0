const item = ({ entrada, posição }) => ({
  valor: entrada[posição],
  posição: posição + 1,
})

const tipo_do_item = item => item?.tipo
  ?? Object.keys(item ?? {}).find(chave => chave !== "início" && chave !== "fim")

const valor_do_item = (entrada, posição) =>
  entrada[posição]?.valor ?? entrada[posição]?.[tipo_do_item(entrada[posição])]

const posição = ({ posição }) => ({
  valor: posição,
  posição,
})

const sucesso = valor => ({ posição }) => ({
  valor,
  posição,
})

export const falha = erro => ({ posição }) => ({
  erro,
  posição,
})

const então = (analisador, continuação) => ({ entrada, posição }) => {
  const resultado_1 = analisador({ entrada, posição })
  if (resultado_1.erro) return resultado_1
  return continuação(resultado_1.valor)({ entrada, posição: resultado_1.posição })
}

const senão = (analisador, continuação) => ({ entrada, posição }) => {
  const resultado_1 = analisador({ entrada, posição })
  if (! resultado_1.erro) return resultado_1
  return continuação(resultado_1.erro)({ entrada, posição: resultado_1.posição })
}

export const alternativa = (...analisadores) => então(
  posição,
  início => senão(
    analisadores[0],
    erro_1 => então(
      posição,
      fim => {
        if (analisadores.length === 1 || fim > início) return falha(erro_1)
        return senão(
          alternativa(
            ...analisadores.slice(1)
          ),
          erro_2 => então(
            posição,
            fim => fim > início
              ? falha(erro_2)
              : falha(
                [...new Set(`${erro_1} | ${erro_2}`.split(" | "))]
                  .sort((a, b) => a.localeCompare(b))
                  .join(" | ")
              )
          )
        )
      }
    )
  )
)

export const sequência = (...analisadores) => ({ entrada, posição }) => {
  let valor = []
  let posição_atual = posição

  for (const analisador of analisadores) {
    const resultado = analisador({ entrada, posição: posição_atual })
    if (resultado.erro) return resultado
    valor = [...valor, resultado.valor]
    posição_atual = resultado.posição
  }

  return { valor, posição: posição_atual }
}

export const símbolo = texto => ({ entrada, posição }) => {
  const encontrado = valor_do_item(entrada, posição)
  if (encontrado === texto) return {
    valor: entrada[posição],
    posição: posição + 1,
  }
  return { erro: `"${texto.replace(/"/g, '\\"')}"`, posição }
}

export const lista = (analisador) => ({ entrada, posição }) => {
  const resultado_1 = analisador({ entrada, posição })
  if (resultado_1.posição <= posição) return {
    valor: [],
    posição,
  }
  const prosseguir = posição => {
    const resultado_2 = lista(analisador)({ entrada, posição })
    if (resultado_2.posição <= posição) return { valor: [resultado_1.valor], posição: resultado_1.posição }
    return {
      valor: [resultado_1.valor, ...resultado_2.valor],
      posição: resultado_2.posição,
    }
  }
  return prosseguir(resultado_1.posição)
}

export const opcional = (analisador, valor_padrão) => ({ entrada, posição }) => {
  const resultado = analisador({ entrada, posição })
  if (! resultado.erro) return resultado
  if (resultado.posição > posição) return resultado
  return {
    valor: valor_padrão,
    posição,
  }
}

export const tente = analisador => ({ entrada, posição }) => {
  const resultado = analisador({ entrada, posição })
  if (! resultado.erro) return resultado
  return {
    ...resultado,
    posição,
  }
}

export const encadeamento = (analisador, continuação) => ({ entrada, posição }) => {
  const resultado_1 = analisador({ entrada, posição })
  if (resultado_1.erro) return resultado_1
  return continuação(resultado_1.valor)({ entrada, posição: resultado_1.posição })
}

export const mapear = (analisador, transformação) => ({ entrada, posição }) => {
  const resultado = analisador({ entrada, posição })
  if (resultado.erro) return resultado
  return {
    ...resultado,
    valor: transformação(resultado.valor),
  }
}

export const repetição = (analisador, separador) => ({ entrada, posição }) => {
  const resultado_1 = analisador({ entrada, posição })
  if (resultado_1.erro) {
    if (resultado_1.posição > posição) return resultado_1
    return {
      valor: [],
      posição,
    }
  }

  let valor = [resultado_1.valor]
  let posição_atual = resultado_1.posição

  while (true) {
    if (separador) {
      const resultado_separador = separador({ entrada, posição: posição_atual })
      if (resultado_separador.erro) {
        if (resultado_separador.posição > posição_atual) return resultado_separador
        break
      }

      const resultado_item = analisador({ entrada, posição: resultado_separador.posição })
      if (resultado_item.erro) {
        if (resultado_item.posição > resultado_separador.posição) return resultado_item
        posição_atual = resultado_separador.posição
        break
      }

      valor = [...valor, resultado_item.valor]
      posição_atual = resultado_item.posição
    } else {
      const resultado_item = analisador({ entrada, posição: posição_atual })
      if (resultado_item.erro) {
        if (resultado_item.posição > posição_atual) return resultado_item
        break
      }

      valor = [...valor, resultado_item.valor]
      posição_atual = resultado_item.posição
    }

    if (posição_atual <= posição) break
  }

  return { valor, posição: posição_atual }
}

export const direita = (esquerda, direita) => ({ entrada, posição }) => {
  const resultado_1 = esquerda({ entrada, posição })
  if (resultado_1.erro) return resultado_1
  const resultado_2 = direita({ entrada, posição: resultado_1.posição })
  return resultado_2
}

export const esquerda = (esquerda, direita) => ({ entrada, posição }) => {
  const resultado_1 = esquerda({ entrada, posição })
  if (resultado_1.erro) return resultado_1
  const resultado_2 = direita({ entrada, posição: resultado_1.posição })
  if (resultado_2.erro) return resultado_2
  return {
    valor: resultado_1.valor,
    posição: resultado_2.posição,
  }
}

export const prever = (condição, analisador_se, analisador_senão) => estado => {
  const resultado = condição(estado)
  const satisfeita = ! resultado.erro && Boolean(resultado.valor)
  return (satisfeita ? analisador_se : analisador_senão)(estado)
}

export const tipo = tipo => ({ entrada, posição }) => {
  const item = entrada[posição]
  const valor = item?.[tipo] ?? item?.valor
  if (tipo_do_item(item) === tipo) return {
    valor: { [tipo]: valor },
    posição: posição + 1,
  }
  return { erro: tipo, posição }
}

export const fim = ({ entrada, posição }) => {
  if (posição !== entrada.length) return { erro: "fim da entrada", posição }
  return {
    valor: undefined,
    posição: entrada[posição - 1]?.fim ?? posição,
  }
}