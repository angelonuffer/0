export const item = ({ entrada, posição }) => {
  if (posição >= entrada.length) return { erro: "item", posição }
  return { valor: entrada[posição], posição: posição + 1 }
}

export const observar = deslocamento => ({ entrada, posição }) => {
  return {
    valor: entrada[posição + deslocamento],
    posição,
  }
}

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

export const alternativa = (...analisadores) => {
  if (analisadores.length === 0) return falha("alternativa")
  return analisadores.slice(0, -1).reduceRight(
    (analisador_2, analisador_1) => então(
      posição,
      início => senão(
        analisador_1,
        erro_1 => então(
          posição,
          fim_1 => fim_1 > início
            ? falha(erro_1)
            : senão(
              analisador_2,
              erro_2 => então(
                posição,
                fim_2 => fim_2 > fim_1
                  ? falha(erro_2)
                  : fim_1 > fim_2
                    ? falha(erro_1)
                    : falha(
                      [...new Set(`${erro_1} | ${erro_2}`.split(" | "))]
                        .sort((a, b) => a.localeCompare(b))
                        .join(" | ")
                    )
              )
            )
        )
      )
    ),
    analisadores.at(-1)
  )
}

export const sequência = (...analisadores) => analisadores.reduce(
  (anteriores, analisador) => então(
    anteriores,
    valores => então(
      analisador,
      valor => sucesso([...valores, valor])
    )
  ),
  então(posição, () => sucesso([]))
)

export const símbolo = texto => ({ entrada, posição }) => {
  const encontrado = entrada[posição]?.valor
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

export const opcional = (analisador, valor_padrão) => então(
  posição,
  início => senão(
    analisador,
    erro => então(
      posição,
      fim => fim > início
        ? falha(erro)
        : sucesso(valor_padrão)
    )
  )
)

export const encadeamento = (analisador, continuação) => ({ entrada, posição }) => {
  const resultado_1 = analisador({ entrada, posição })
  if (resultado_1.erro) return resultado_1
  return continuação(resultado_1.valor)({ entrada, posição: resultado_1.posição })
}

export const mapear = (analisador, transformação) => então(
  analisador,
  valor => sucesso(transformação(valor))
)

export const repetição = (analisador, separador) => {
  const continuar_sem_separador = valores => então(
    posição,
    início => senão(
      então(
        analisador,
        valor => então(
          posição,
          fim => fim <= início
            ? sucesso([...valores, valor])
            : continuar_sem_separador([...valores, valor])
        )
      ),
      erro => então(
        posição,
        fim => fim > início
          ? falha(erro)
          : sucesso(valores)
      )
    )
  )

  const continuar_com_separador = valores => então(
    posição,
    início => senão(
      então(
        separador,
        () => então(
          posição,
          fim_separador => senão(
            então(
              analisador,
              valor => então(
                posição,
                fim_item => fim_item <= fim_separador
                  ? sucesso([...valores, valor])
                  : continuar_com_separador([...valores, valor])
              )
            ),
            erro => então(
              posição,
              fim_item => fim_item > fim_separador
                ? falha(erro)
                : sucesso(valores)
            )
          )
        )
      ),
      erro => então(
        posição,
        fim => fim > início
          ? falha(erro)
          : sucesso(valores)
      )
    )
  )

  return então(
    posição,
    início => senão(
      então(
        analisador,
        valor => separador
          ? continuar_com_separador([valor])
          : continuar_sem_separador([valor])
      ),
      erro => então(
        posição,
        fim => fim > início
          ? falha(erro)
          : sucesso([])
      )
    )
  )
}

export const direita = (esquerda, direita) => então(
  esquerda,
  () => direita
)

export const esquerda = (esquerda, direita) => mapear(
  sequência(esquerda, direita),
  ([valor]) => valor
)

export const prever = (condição, analisador_se, analisador_senão) => estado => {
  const resultado = condição(estado)
  const satisfeita = ! resultado.erro && Boolean(resultado.valor)
  return (satisfeita ? analisador_se : analisador_senão)(estado)
}

export const mesma_linha = analisador => encadeamento(
  sequência(observar(-1), observar(0)),
  ([anterior, próximo]) => anterior === undefined
    || próximo === undefined
    || próximo.linha !== anterior.linha
    || próximo.modelo_texto?.startsWith("}")
    ? falha("mesma linha")
    : analisador,
)

export const tipo = tipo => encadeamento(
  posição,
  início => senão(
    encadeamento(
      item,
      token => token.tipo === tipo
        ? sucesso({ [tipo]: token.valor })
        : ({ entrada }) => falha(tipo)({ entrada, posição: início }),
    ),
    () => ({ entrada }) => falha(tipo)({ entrada, posição: início }),
  ),
)

export const fim = ({ entrada, posição }) => {
  if (posição !== entrada.length) return { erro: "fim da entrada", posição }
  return {
    valor: undefined,
    posição: entrada[posição - 1]?.fim ?? posição,
  }
}