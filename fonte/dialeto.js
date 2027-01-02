export const item = ({ entrada, posição }) => ({
  valor: entrada[posição],
  posição: posição + 1,
})

export const observar = deslocamento => ({ entrada, posição }) => {
  return {
    valor: entrada[posição + deslocamento],
    posição,
  }
}

export const posição = ({ posição }) => ({
  valor: posição,
  posição,
})

export const sucesso = valor => ({ posição }) => ({
  valor,
  posição,
})

export const falha = erro => ({ posição }) => ({
  erro,
  posição,
})

const composição = Symbol("composição")

// Evita esgotar a pilha e não restaura posições: cada continuação recebe
// a posição retornada pelo analisador anterior.
const compor = (analisador, continuação, em_falha) => {
  const composto = estado_inicial => {
    let estado = { entrada: estado_inicial.entrada, posição: estado_inicial.posição }
    let atual = composto
    const continuações = []
    let resultado

    while (true) {
      if (atual?.[composição]) {
        const passo = atual[composição]
        continuações.push(passo)
        atual = passo.analisador
        continue
      }

      resultado = atual({ entrada: estado.entrada, posição: estado.posição })
      let continuar = false
      while (continuações.length > 0) {
        const passo = continuações.pop()
        if (Boolean(resultado.erro) === passo.em_falha) {
          estado = { entrada: estado.entrada, posição: resultado.posição }
          atual = passo.continuação(passo.em_falha ? resultado.erro : resultado.valor)
          continuar = true
          break
        }
      }
      if (!continuar) return resultado
    }
  }
  composto[composição] = { analisador, continuação, em_falha }
  return composto
}

export const então = (analisador, continuação) => compor(analisador, continuação, false)

export const senão = (analisador, continuação) => compor(analisador, continuação, true)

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

export const símbolo = texto => {
  const mensagem = `"${texto.replace(/"/g, '\\"')}"`
  return prever(
    mapear(observar(0), token => token?.valor === texto),
    item,
    falha(mensagem),
  )
}

export const lista = analisador => {
  const continuar = valores => então(
    posição,
    início => senão(
      então(
        analisador,
        valor => então(
          posição,
          fim => fim <= início
            ? sucesso(valores)
            : continuar([...valores, valor])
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

  return continuar([])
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

export const mapear = (analisador, transformação) => então(
  analisador,
  valor => sucesso(transformação(valor))
)

export const validar = (analisador, condição, erro) => então(
  analisador,
  valor => condição(valor) ? sucesso(valor) : falha(erro)
)

export const validar_com_posição = (analisador, validação, erro = "validação") => então(
  analisador,
  valor => então(
    posição,
    posição_final => validação(valor, posição_final)
      ? sucesso(valor)
      : falha(erro),
  ),
)

export const exigir_fim_da_entrada = analisador => então(
  analisador,
  valor => prever(
    mapear(observar(0), token => token?.tipo === "fim"),
    sucesso(valor),
    falha("fim da entrada"),
  ),
)

export const mapear_posição_para_código = analisador => estado => {
  const resultado = analisador(estado)
  const posição_no_código = estado.entrada[resultado.posição]?.início
    ?? estado.entrada.fim_da_entrada
    ?? estado.entrada.at(-1)?.fim
    ?? (estado.entrada.at(-1)?.tipo === "fim" ? estado.entrada.at(-2)?.fim : undefined)
    ?? estado.posição

  return {
    ...resultado,
    posição: posição_no_código,
  }
}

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
        valor => então(
          posição,
          fim => fim <= início
            ? sucesso([valor])
            : separador
              ? continuar_com_separador([valor])
              : continuar_sem_separador([valor])
        )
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

export const prever = (condição, analisador_se, analisador_senão) => então(
  senão(condição, () => sucesso(false)),
  satisfeita => satisfeita ? analisador_se : analisador_senão,
)

export const mesma_linha = analisador => então(
  sequência(observar(-1), observar(0)),
  ([anterior, próximo]) => anterior === undefined
    || próximo === undefined
    || próximo.linha !== anterior.linha
    || próximo.modelo_texto?.startsWith("}")
    ? falha("mesma linha")
    : analisador,
)

export const tipo = tipo => prever(
  mapear(observar(0), token => token?.tipo === tipo),
  mapear(item, token => ({ [tipo]: token.valor })),
  falha(tipo),
)