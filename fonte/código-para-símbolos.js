import { então, falha, item, mapear, observar, posição, sequência, sucesso } from "./dialeto.js"

const próximos = sequência(observar(0), observar(1), observar(2))
const consumir = quantidade => quantidade === 1
  ? item
  : mapear(
    sequência(...Array.from({ length: quantidade }, () => item)),
    caracteres => caracteres.join(""),
  )

const procurar = (deslocamento, condição) => então(
  sequência(observar(deslocamento), observar(deslocamento + 1)),
  ([atual, próximo]) => atual === undefined
    ? sucesso(false)
    : condição(atual, próximo)
      ? sucesso(true)
      : procurar(deslocamento + 1, condição),
)

const caractere_unicode = (primeiro, segundo) => (
  primeiro >= "\uD800" && primeiro <= "\uDBFF"
  && segundo >= "\uDC00" && segundo <= "\uDFFF"
    ? primeiro + segundo
    : primeiro
)

const operadores = ["===", "!==", "??", "=>", ">=", "<=", "==", "!=", "&&", "||", "|>", "**", "?", "|", "+", "*", "/", "%", ">", "<", "!", "-"]
const pontuações = ["...", "[", "]", "{", "}", "(", ")", ";", ":", "#", "$", "=", "@"]

const linha_inicial = (distância, anterior = undefined, linha = 1) => distância === 0
  ? sucesso({ linha, anterior })
  : então(observar(-distância), atual => linha_inicial(
    distância - 1,
    atual,
    linha + (atual === "\r" || (atual === "\n" && anterior !== "\r") ? 1 : 0),
  ))

export const código_para_símbolos = então(posição, início => então(linha_inicial(início), início_da_análise => {
    const tokens = []
    const modelos = []
    let linha = início_da_análise.linha
    let continuação_de_crlf = início_da_análise.anterior === "\r"

    const erro = então(posição, índice => falha(`Erro léxico na posição ${índice}`))

    const registrar = (tipo, início, partes) => então(posição, fim => {
      const valor = partes.join("")
      if (tipo !== "ignore") {
        tokens.push({ tipo, valor, [tipo]: valor, início, fim, linha })
      }
      linha += (valor.match(/\r\n|[\r\n]/g) ?? []).length
        - (continuação_de_crlf && valor.startsWith("\n") ? 1 : 0)
      continuação_de_crlf = false
      return próximo_token()
    })

    const ler_enquanto = (partes, condição, terminar) => então(próximos, ([atual, próximo]) => {
      const caractere = caractere_unicode(atual, próximo)
      if (atual === undefined || !condição(caractere, atual, próximo)) return terminar()
      return então(consumir(caractere.length), valor => {
        partes.push(valor)
        return ler_enquanto(partes, condição, terminar)
      })
    })

    const ler_texto = (partes, terminar) => então(observar(0), atual => {
      if (atual === undefined) return erro
      return então(item, valor => {
        partes.push(valor)
        return valor === '"' ? terminar() : ler_texto(partes, terminar)
      })
    })

    const ler_comentário = (partes, profundidade, terminar) => então(próximos, ([atual, próximo]) => {
      if (atual === undefined) return erro
      const par = atual + próximo
      const quantidade = par === "/*" || par === "*/" ? 2 : 1
      return então(consumir(quantidade), valor => {
        partes.push(valor)
        const nova_profundidade = profundidade + (valor === "/*" ? 1 : valor === "*/" ? -1 : 0)
        return nova_profundidade === 0 ? terminar() : ler_comentário(partes, nova_profundidade, terminar)
      })
    })

    const ler_modelo = (partes, início, é_início) => então(próximos, ([atual, próximo]) => {
      if (atual === undefined) return erro
      const fim_interpolação = atual === "$" && próximo === "{"
      const quantidade = fim_interpolação ? 2 : 1
      return então(consumir(quantidade), valor => {
        partes.push(valor)
        if (fim_interpolação || atual === "`") {
          if (é_início) {
            if (fim_interpolação) modelos.push({ profundidade: 0 })
          } else if (atual === "`") {
            modelos.pop()
          }
          return registrar("modelo_texto", início, partes)
        }
        return ler_modelo(partes, início, é_início)
      })
    })

    const fim_sem_delimitador = () => ler_enquanto([], () => true, () => erro)

    const próximo_token = () => então(posição, início => então(próximos, ([atual, seguinte, terceiro]) => {
      if (atual === undefined) {
        tokens.push({ tipo: "fim" })
        Object.defineProperty(tokens, "fim_da_entrada", { value: início })
        return sucesso(tokens)
      }

      const partes = []
      const registrar_como = tipo => () => registrar(tipo, início, partes)
      const iniciar = (quantidade, continuação) => então(consumir(quantidade), valor => {
        partes.push(valor)
        return continuação()
      })
      const modelo = modelos.at(-1)

      if (/^\s$/.test(atual)) {
        return ler_enquanto(partes, caractere => /^\s$/u.test(caractere), registrar_como("ignore"))
      }
      if (atual === "/" && seguinte === "/") {
        return ler_enquanto(partes, caractere => caractere !== "\r" && caractere !== "\n", registrar_como("ignore"))
      }
      if (atual === "/" && seguinte === "*") {
        return iniciar(2, () => ler_comentário(partes, 1, registrar_como("ignore")))
      }
      if (atual === '"') return iniciar(1, () => ler_texto(partes, registrar_como("texto")))
      if (atual === "`") {
        return então(procurar(1, caractere => caractere === "`"), encontrado => encontrado
          ? iniciar(1, () => ler_modelo(partes, início, true))
          : fim_sem_delimitador())
      }
      if (atual === "}" && modelo?.profundidade === 0) {
        return então(procurar(1, (caractere, próximo) => caractere === "`" || (caractere === "$" && próximo === "{")), encontrado => encontrado
          ? iniciar(1, () => ler_modelo(partes, início, false))
          : pontuação())
      }
      if (/^[0-9]$/.test(atual)) {
        return ler_enquanto(partes, caractere => /^[0-9]$/.test(caractere), registrar_como("número"))
      }
      const caractere = caractere_unicode(atual, seguinte)
      if (/^[\p{L}_]$/u.test(caractere)) {
        return ler_enquanto(partes, letra => /^[\p{L}\p{N}_]$/u.test(letra), registrar_como("identificador"))
      }

      const entrada_próxima = atual + (seguinte ?? "") + (terceiro ?? "")
      const operador = operadores.find(opção => entrada_próxima.startsWith(opção))
      if (operador) return iniciar(operador.length, registrar_como("operador"))
      return pontuação()

      function pontuação() {
        const texto = atual + (seguinte ?? "") + (terceiro ?? "")
        const sinal = pontuações.find(opção => texto.startsWith(opção))
        if (!sinal) return erro
        return iniciar(sinal.length, () => {
          if (modelo && sinal === "{") modelo.profundidade++
          if (modelo && sinal === "}" && modelo.profundidade > 0) modelo.profundidade--
          return registrar_como("pontuação")()
        })
      }
    }))

    return próximo_token()
}))
