import { alternativa, então, esquerda, exigir_fim_da_entrada, falha, mapear, mapear_posição_para_código, mesma_linha, observar, opcional, prever, repetição, sequência, sucesso, símbolo, tipo, validar, validar_com_posição } from "./dialeto.js"

const expressão_diferida = estado => expressão(estado)
const expressão_diferida_sem_fatia = estado => ternário_sem_fatia(estado)
const ramo_sem_fatia_diferida = estado => ramo_sem_fatia(estado)
const parâmetro_da_função_diferido = estado => parâmetro_da_função(estado)
const unário_diferido = estado => unário(estado)

const operações = (analisador, operadores) => então(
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
    expressão_diferida,
    símbolo(")"),
  ),
  ([, árvore]) => ({ ...árvore, agrupado: true }),
)(estado)

const prefixo = alternativa(
  então(
    símbolo("@"),
    () => prever(
      mapear(observar(0), token => token?.tipo === "texto"),
      mapear(tipo("texto"), texto => ({ módulo: texto.texto })),
      mapear(
        validar(
          tipo("identificador"),
          nome => ["definir", "remover", "mesclar", "buscar", "mapear"].includes(nome.identificador),
          "operação de coleção",
        ),
        nome => ({ intrínseca: nome.identificador, argumentos: [] }),
      ),
    ),
  ),
  então(
    alternativa(símbolo("!"), símbolo("#")),
    operador => mapear(
      unário_diferido,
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

const modelo_texto_simples = mapear(
  prever(
    mapear(
      observar(0),
      token => token?.tipo === "modelo_texto"
        && !token.valor.startsWith("}"),
    ),
    tipo("modelo_texto"),
    falha("modelo_texto"),
  ),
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
  mapear(
    observar(0),
    token => token?.tipo === "modelo_texto" && token.valor.includes("${"),
  ),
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

const átomo = alternativa(
  tipo("identificador"),
  tipo("número"),
  tipo("texto"),
  modelo_texto,
  lista,
  objeto,
  agrupamento,
)

const unário = alternativa(prefixo, átomo)

const concluir_fatia = início => mapear(
  sequência(símbolo(":"), opcional(unário, undefined)),
  ([, fim]) => ({
    fatia: {
      ...(início === undefined
        ? {}
        : { início: início.número === undefined ? início : Number(início.número) }),
      ...(fim === undefined
        ? {}
        : { fim: fim.número === undefined ? fim : Number(fim.número) }),
    },
  }),
)

const argumento = alternativa(
  concluir_fatia(undefined),
  então(
    unário,
    início => prever(
      mapear(observar(0), token => token?.valor === ":"),
      concluir_fatia(início),
      sucesso(início),
    ),
  ),
)

const aplicação = então(
  unário,
  função => mapear(
    repetição(mesma_linha(argumento)),
    argumentos => argumentos.reduce(
      (função, argumento) => ({ aplicação: { função, argumento } }),
      função,
    ),
  ),
)

const potência = operações(aplicação, ["**"])
const produto = operações(potência, ["*", "/", "%"])
const soma = operações(produto, ["+", "-"])
const comparação = operações(soma, [">", ">=", "<", "<="])
const igualdade = operações(comparação, ["==", "!=", "===", "!=="])
const conjunção = operações(igualdade, ["&&"])
const disjunção = operações(conjunção, ["||"])
const expressão_com_operadores = operações(disjunção, ["??"])

const pipeline = então(
  expressão_com_operadores,
  esquerda => mapear(
    repetição(sequência(alternativa(...["|>"].map(símbolo)), expressão_com_operadores)),
    etapas => etapas.reduce(
      (valor, [, direita]) => ({ aplicação: { função: direita, argumento: valor } }),
      esquerda,
    ),
  ),
)

const aplicação_sem_fatia = então(
  unário,
  função => mapear(
    repetição(mesma_linha(unário)),
    argumentos => argumentos.reduce(
      (função, argumento) => ({ aplicação: { função, argumento } }),
      função,
    ),
  ),
)

const potência_sem_fatia = operações(aplicação_sem_fatia, ["**"])
const produto_sem_fatia = operações(potência_sem_fatia, ["*", "/", "%"])
const soma_sem_fatia = operações(produto_sem_fatia, ["+", "-"])
const comparação_sem_fatia = operações(soma_sem_fatia, [">", ">=", "<", "<="])
const igualdade_sem_fatia = operações(comparação_sem_fatia, ["==", "!=", "===", "!=="])
const conjunção_sem_fatia = operações(igualdade_sem_fatia, ["&&"])
const disjunção_sem_fatia = operações(conjunção_sem_fatia, ["||"])
const expressão_com_operadores_sem_fatia = operações(disjunção_sem_fatia, ["??"])

const pipeline_sem_fatia = então(
  expressão_com_operadores_sem_fatia,
  esquerda => mapear(
    repetição(sequência(
      alternativa(...["|>"].map(símbolo)),
      expressão_com_operadores_sem_fatia,
    )),
    etapas => etapas.reduce(
      (valor, [, direita]) => ({ aplicação: { função: direita, argumento: valor } }),
      esquerda,
    ),
  ),
)

const ternário_sem_fatia = então(
  pipeline_sem_fatia,
  condição => mapear(
    opcional(
      sequência(
        símbolo("?"),
        ramo_sem_fatia_diferida,
        símbolo(":"),
        ramo_sem_fatia_diferida,
      ),
      undefined,
    ),
    resultado => resultado === undefined
      ? condição
      : {
        ternário: {
          condição,
          verdadeiro: resultado[1],
          falso: resultado[3],
        },
      },
  ),
)

const ternário = então(
  pipeline,
  condição => mapear(
    opcional(
      sequência(
        símbolo("?"),
        ramo_sem_fatia_diferida,
        símbolo(":"),
        ramo_sem_fatia_diferida,
      ),
      undefined,
    ),
    resultado => resultado === undefined
      ? condição
      : {
        ternário: {
          condição,
          verdadeiro: resultado[1],
          falso: resultado[3],
        },
      },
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

const bloco_do_corpo_da_função = validar(
  mapear(
    sequência(
      elemento_do_corpo_da_função,
      repetição(elemento_do_corpo_da_função),
    ),
    ([primeira, demais]) => ({ bloco: [primeira, ...demais] }),
  ),
  ({ bloco }) => {
    const última = bloco.at(-1)
    return última.associação === undefined && última.guarda === undefined
  },
  "expressão final",
)

const corpo_da_função = prever(
  mapear(observar(0), token => token?.valor === "$" || token?.valor === "|"),
  bloco_do_corpo_da_função,
  expressão_diferida,
)

const nome_da_chave = chave =>
  chave.identificador !== undefined
    ? chave.identificador
    : chave.texto.slice(1, -1)

const chave_do_objeto = alternativa(
  tipo("identificador"),
  tipo("texto"),
)

const membro_do_parâmetro = então(
  chave_do_objeto,
  chave => mapear(
    opcional(
      sequência(símbolo(":"), parâmetro_da_função_diferido),
      undefined,
    ),
    resultado => {
      const nome = nome_da_chave(chave)
      return [
        nome,
        resultado === undefined ? nome : resultado[1],
      ]
    },
  ),
)

const resto_do_parâmetro = mapear(
  sequência(símbolo("..."), tipo("identificador")),
  ([, identificador]) => identificador.identificador,
)

const parâmetro_objeto_da_função = mapear(
  sequência(
    símbolo("{"),
    opcional(repetição(membro_do_parâmetro, símbolo(";")), []),
    opcional(resto_do_parâmetro, undefined),
    símbolo("}"),
  ),
  ([, membros, nome]) => ({
    objeto: Object.fromEntries(membros),
    ...(nome === undefined ? {} : { resto: nome }),
  }),
)

const parâmetro_lista_da_função = mapear(
  sequência(
    símbolo("["),
    opcional(repetição(parâmetro_da_função_diferido, símbolo(";")), []),
    opcional(resto_do_parâmetro, undefined),
    símbolo("]"),
  ),
  ([, elementos, nome]) => ({
    lista: elementos,
    ...(nome === undefined ? {} : { resto: nome }),
  }),
)

const parâmetro_da_função = alternativa(
  mapear(
    tipo("identificador"),
    identificador => identificador.identificador,
  ),
  parâmetro_lista_da_função,
  parâmetro_objeto_da_função,
)

const função = mapear(
  sequência(
    parâmetro_da_função,
    símbolo("=>"),
    corpo_da_função,
  ),
  ([parâmetro, , corpo]) => ({
    função: { parâmetro, corpo },
  }),
)

const após_delimitador = (deslocamento, pilha) => então(
  observar(deslocamento),
  token => {
    if (!token) return sucesso(false)
    const delimitador = token.pontuação
    if (delimitador === "...") {
      return então(
        sequência(observar(deslocamento + 1), observar(deslocamento + 2)),
        ([nome, próximo]) => nome?.tipo === "identificador" && próximo?.pontuação === pilha.at(-1)
          ? após_delimitador(deslocamento + 2, pilha)
          : sucesso(false),
      )
    }
    if (delimitador === "[" || delimitador === "{") {
      return após_delimitador(deslocamento + 1, [...pilha, delimitador === "[" ? "]" : "}"])
    }
    if (delimitador === "]" || delimitador === "}") {
      if (pilha.at(-1) !== delimitador) return sucesso(false)
      if (pilha.length === 1) {
        return mapear(observar(deslocamento + 1), próximo => próximo?.valor === "=>")
      }
      return após_delimitador(deslocamento + 1, pilha.slice(0, -1))
    }
    return após_delimitador(deslocamento + 1, pilha)
  },
)

const início_de_função = então(
  observar(0),
  token => token?.tipo === "identificador"
    ? mapear(observar(1), próximo => próximo?.valor === "=>")
    : token?.pontuação === "[" || token?.pontuação === "{"
      ? após_delimitador(1, [token.pontuação === "[" ? "]" : "}"])
      : sucesso(false),
)

const ramo_sem_fatia = prever(
  início_de_função,
  função,
  expressão_diferida_sem_fatia,
)

const expressão = prever(
  início_de_função,
  função,
  ternário,
)

const elemento_do_bloco = alternativa(associação, expressão_diferida)

const bloco = mapear(
  validar_com_posição(
    sequência(
      elemento_do_bloco,
      repetição(elemento_do_bloco),
    ),
    ([primeira, demais], posição_final) => {
      const elementos = [primeira, ...demais]
      const última = elementos.at(-1)
      const exige_expressão_final = elementos.length > 1
        || primeira.associação !== undefined
      return !exige_expressão_final
        || última.associação === undefined && última.guarda === undefined
    },
    "expressão final",
  ),
  ([primeira, demais]) => {
    const elementos = [primeira, ...demais]
    return elementos.length === 1
      && primeira.texto === undefined
      && primeira.modelo_texto === undefined
      ? primeira
      : { bloco: elementos }
  },
)

export const símbolos_para_árvore = mapear_posição_para_código(
  exigir_fim_da_entrada(bloco),
)
