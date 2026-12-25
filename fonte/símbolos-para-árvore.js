import { alternativa, encadeamento, esquerda, fim, mapear, opcional, prever, repetição, sequência, símbolo, tipo } from "./dialeto.js"

let expressão
let unário
let átomo

const expressão_diferida = estado => expressão(estado)

const operações = (analisador, operadores) => encadeamento(
  analisador,
  árvore => mapear(
    repetição(sequência(alternativa(...operadores.map(símbolo)), analisador)),
    operações => operações.reduce((esquerda, [operador, direita]) => ({
      operação: {
        operador: operador.operador,
        esquerda,
        direita,
      },
    }), árvore),
  ),
)

const agrupamento = estado => mapear(
  sequência(
    símbolo("("),
    expressão,
    símbolo(")"),
  ),
  ([, árvore]) => ({ ...árvore, agrupado: true }),
)(estado)

const prefixo = alternativa(
  mapear(
    sequência(símbolo("@"), tipo("texto")),
    ([, texto]) => ({ módulo: texto.texto }),
  ),
  encadeamento(
    alternativa(símbolo("!"), símbolo("#")),
    operador => mapear(
      unário,
      direita => ({
        operação: {
          operador: operador.operador ?? operador.pontuação,
          direita,
        },
      }),
    ),
  ),
)

const texto_inicial = texto => texto
  .replace(/^`/, "")
  .replace(/\$\{$/, "")

const texto_seguinte = texto => texto
  .replace(/^\}/, "")
  .replace(/\$\{$|`$/, "")

const inicia_interpolação = ({ entrada, posição }) =>
  entrada[posição]?.modelo_texto?.includes("${") ?? false

const modelo_texto_simples = mapear(
  tipo("modelo_texto"),
  literal => ({ modelo_texto: literal.modelo_texto }),
)

const modelo_texto_interpolado = mapear(
  sequência(
    tipo("modelo_texto"),
    repetição(
      sequência(
        expressão_diferida,
        tipo("modelo_texto"),
      ),
    ),
  ),
  ([inicial, partes]) => ({
    modelo_texto: partes.reduce(
      (resultado, [valor, literal]) => [
        ...resultado,
        valor,
        texto_seguinte(literal.modelo_texto),
      ],
      [texto_inicial(inicial.modelo_texto)],
    ),
  }),
)

const modelo_texto = prever(
  inicia_interpolação,
  modelo_texto_interpolado,
  modelo_texto_simples,
)

const elemento_da_lista = alternativa(
  mapear(
    sequência(símbolo("..."), expressão_diferida),
    ([, valor]) => ({ espalhamento: valor }),
  ),
  expressão_diferida,
)

const lista = mapear(
  sequência(
    símbolo("["),
    opcional(
      repetição(elemento_da_lista, símbolo(";")),
      [],
    ),
    símbolo("]"),
  ),
  ([, elementos]) => ({
    lista: elementos,
  }),
)

const membro_do_objeto = alternativa(
  mapear(
    sequência(símbolo("..."), expressão_diferida),
    ([, valor]) => ({ espalhamento: valor }),
  ),
  mapear(
    sequência(
      alternativa(tipo("texto"), tipo("identificador")),
      símbolo(":"),
      expressão_diferida,
    ),
    ([chave, , valor]) => [
      chave.texto === undefined ? chave.identificador : chave.texto.slice(1, -1),
      valor,
    ],
  ),
)

const objeto = mapear(
  sequência(
    símbolo("{"),
    opcional(
      repetição(membro_do_objeto, símbolo(";")),
      [],
    ),
    símbolo("}"),
  ),
  ([, membros]) => {
    return {
      objeto: Object.fromEntries(
        membros.filter(membro => !membro.espalhamento).map(membro => membro),
      ),
      ...(membros.some(membro => membro.espalhamento !== undefined)
        ? { membros }
        : {}),
    }
  },
)

átomo = alternativa(
  tipo("identificador"),
  tipo("número"),
  tipo("texto"),
  modelo_texto,
  lista,
  objeto,
  agrupamento,
)

unário = alternativa(prefixo, átomo)

const fatia = alternativa(
  mapear(
    sequência(
      tipo("número"),
      símbolo(":"),
      opcional(tipo("número"), undefined),
    ),
    ([início, , fim]) => ({
      fatia: {
        início: Number(início.número),
        ...(fim === undefined ? {} : { fim: Number(fim.número) }),
      },
    }),
  ),
  mapear(
    sequência(
      símbolo(":"),
      opcional(tipo("número"), undefined),
    ),
    ([, fim]) => ({
      fatia: fim === undefined
        ? {}
        : { fim: Number(fim.número) },
    }),
  ),
)

const fatia_iniciada = alternativa(
  símbolo(":"),
  sequência(tipo("número"), símbolo(":")),
)

const aplicação = encadeamento(
  unário,
  função => ({ entrada, posição }) => {
    const linha = entrada[posição - 1]?.linha
    const argumento = estado => {
      const próximo = entrada[estado.posição]
      if (próximo?.linha !== linha || próximo?.modelo_texto?.startsWith("}")) {
        return { erro: "aplicação", posição: estado.posição }
      }
      return prever(
        estado => !fatia_iniciada(estado).erro,
        fatia,
        unário,
      )(estado)
    }
    const resultado = repetição(argumento)({ entrada, posição })
    if (resultado.erro) return resultado
    return {
      ...resultado,
      valor: resultado.valor.reduce(
        (função, argumento) => ({ aplicação: { função, argumento } }),
        função,
      ),
    }
  },
)

const produto = operações(aplicação, ["*", "/"])
const soma = operações(produto, ["+", "-"])
const comparação = operações(soma, [">", ">=", "<", "<="])
const igualdade = operações(comparação, ["==", "!="])
const conjunção = operações(igualdade, ["&&"])
const expressão_com_operadores = operações(conjunção, ["||"])

const pipeline = encadeamento(
  expressão_com_operadores,
  esquerda => mapear(
    repetição(sequência(alternativa(...["|>"].map(símbolo)), expressão_com_operadores)),
    etapas => etapas.reduce(
      (valor, [, direita]) => ({ aplicação: { função: direita, argumento: valor } }),
      esquerda,
    ),
  ),
)

const guarda = mapear(
  sequência(
    símbolo("|"),
    expressão_diferida,
    símbolo("=>"),
    expressão_diferida,
  ),
  ([, condição, , corpo]) => ({ guarda: { condição, corpo } }),
)

const associação = mapear(
  sequência(
    símbolo("$"),
    tipo("identificador"),
    símbolo("="),
    expressão_diferida,
  ),
  ([, nome, , valor]) => ({
    associação: { identificador: nome.identificador, valor },
  }),
)

const elemento_do_corpo_da_função = alternativa(
  guarda,
  associação,
  expressão_diferida,
)

const bloco_do_corpo_da_função = ({ entrada, posição }) => {
  const resultado = sequência(
    elemento_do_corpo_da_função,
    repetição(elemento_do_corpo_da_função),
  )({ entrada, posição })
  if (resultado.erro) return resultado

  const [primeira, demais] = resultado.valor
  const elementos = [primeira, ...demais]
  const última = elementos.at(-1)
  if (última.associação !== undefined || última.guarda !== undefined) {
    return { erro: "expressão final", posição: resultado.posição }
  }
  return {
    valor: { bloco: elementos },
    posição: resultado.posição,
  }
}

const corpo_da_função = estado => {
  const próximo = estado.entrada[estado.posição]
  return próximo?.pontuação === "$" || próximo?.operador === "|"
    ? bloco_do_corpo_da_função(estado)
    : expressão_diferida(estado)
}

const função = mapear(
  sequência(
    tipo("identificador"),
    símbolo("=>"),
    corpo_da_função,
  ),
  ([parâmetro, , corpo]) => ({
    função: { parâmetro: parâmetro.identificador, corpo },
  }),
)

expressão = prever(
  estado => !sequência(tipo("identificador"), símbolo("=>"))(estado).erro,
  função,
  pipeline,
)

const elemento_do_bloco = alternativa(associação, expressão)

const bloco = ({ entrada, posição }) => {
  const resultado = sequência(
    elemento_do_bloco,
    repetição(elemento_do_bloco),
  )({ entrada, posição })
  if (resultado.erro) return resultado

  const [primeira, demais] = resultado.valor
  const elementos = [primeira, ...demais]
  const última = elementos.at(-1)
  if (elementos.length > 1 || primeira.associação !== undefined) {
    if (última.associação !== undefined || última.guarda !== undefined) {
      return { erro: "expressão final", posição: resultado.posição }
    }
  }
  return {
    valor: elementos.length === 1
      && primeira.texto === undefined
      && primeira.modelo_texto === undefined
      ? primeira
      : { bloco: elementos },
    posição: resultado.posição,
  }
}

const analisar_símbolos = esquerda(
  bloco,
  fim,
)

export const símbolos_para_árvore = estado => {
  const resultado = analisar_símbolos(estado)
  if (!resultado.erro) return resultado

  const tokens = estado.entrada
  const posição_no_código = tokens[resultado.posição]?.início
    ?? tokens.fim_da_entrada
    ?? tokens.at(-1)?.fim
    ?? estado.posição

  return {
    ...resultado,
    posição: posição_no_código,
  }
}
