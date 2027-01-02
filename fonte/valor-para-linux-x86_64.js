const BASE = 0x400000
const INÍCIO_CÓDIGO = 64 + 56

export const TIPOS_VALOR_NATIVOS = Object.freeze({
  AUSENTE: 0,
  NULO: 1,
  BOOLEANO: 2,
  NÚMERO: 3,
  TEXTO: 4,
  LISTA: 5,
  OBJETO: 6,
  FUNÇÃO: 7,
})

export const ABI_VALOR_NATIVO = Object.freeze({
  TAMANHO: 24,
  TIPO: 0,
  DADOS: 8,
  EXTRA: 16,
  SEM_AMBIENTE: 0xffffffffffffffffn,
})

export const LIMITES_VALOR_NATIVO = Object.freeze({
  MEMÓRIA: 16 * 1024 * 1024,
  TEXTO: 16 * 1024 * 1024,
  LISTA: 1_000_000,
  OBJETO: 100_000,
  PROFUNDIDADE: 256,
  EXECUTÁVEL: 0x7fffffff,
})

export class ErroDeAlocaçãoNativa extends Error {
  constructor(mensagem) {
    super(mensagem)
    this.name = "ErroDeAlocaçãoNativa"
  }
}

export class MemóriaNativa {
  constructor(limite = LIMITES_VALOR_NATIVO.MEMÓRIA) {
    if (!Number.isSafeInteger(limite) || limite < 0) {
      throw new RangeError("Limite de memória nativa inválido")
    }
    this.limite = limite
    this.posição = 0
    try {
      this.dados = Buffer.alloc(limite)
    } catch (erro) {
      throw new ErroDeAlocaçãoNativa("Falha ao reservar memória nativa")
    }
  }

  alocar(tamanho, alinhamento = 8) {
    if (!Number.isSafeInteger(tamanho) || tamanho < 0) {
      throw new ErroDeAlocaçãoNativa("Tamanho de alocação inválido")
    }
    if (!Number.isSafeInteger(alinhamento) || alinhamento < 1
      || (alinhamento & (alinhamento - 1)) !== 0) {
      throw new ErroDeAlocaçãoNativa("Alinhamento de alocação inválido")
    }
    const posição = this.posição + ((-this.posição) % alinhamento + alinhamento) % alinhamento
    if (posição > this.limite || tamanho > this.limite - posição) {
      throw new ErroDeAlocaçãoNativa("Limite de memória nativa excedido")
    }
    const início = posição
    this.posição = posição + tamanho
    return início
  }

  escrever(referência, dados) {
    if (!Number.isSafeInteger(referência) || referência < 0
      || !Buffer.isBuffer(dados)
      || dados.length > this.limite - referência) {
      throw new ErroDeAlocaçãoNativa("Falha ao escrever na memória nativa")
    }
    dados.copy(this.dados, referência)
  }

  ler(referência, tamanho) {
    if (!Number.isSafeInteger(referência) || referência < 0
      || !Number.isSafeInteger(tamanho) || tamanho < 0
      || tamanho > this.limite - referência) {
      throw new ErroDeAlocaçãoNativa("Referência de memória nativa inválida")
    }
    return this.dados.subarray(referência, referência + tamanho)
  }

  restante() {
    return this.limite - this.posição
  }
}

const elf = (código, dados = Buffer.alloc(0)) => {
  if (!Buffer.isBuffer(código) || !Buffer.isBuffer(dados)) {
    throw new TypeError("Código e dados do ELF devem ser buffers")
  }
  const tamanho = INÍCIO_CÓDIGO + código.length + dados.length
  if (tamanho > LIMITES_VALOR_NATIVO.EXECUTÁVEL) {
    throw new RangeError("Binário excede o limite do executável")
  }
  const cabeçalho = Buffer.alloc(INÍCIO_CÓDIGO)
  cabeçalho.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1])
  cabeçalho.writeUInt16LE(2, 16)
  cabeçalho.writeUInt16LE(62, 18)
  cabeçalho.writeUInt32LE(1, 20)
  cabeçalho.writeBigUInt64LE(BigInt(BASE + INÍCIO_CÓDIGO), 24)
  cabeçalho.writeBigUInt64LE(64n, 32)
  cabeçalho.writeUInt16LE(64, 52)
  cabeçalho.writeUInt16LE(56, 54)
  cabeçalho.writeUInt16LE(1, 56)

  cabeçalho.writeUInt32LE(1, 64)
  cabeçalho.writeUInt32LE(5, 68)
  cabeçalho.writeBigUInt64LE(BigInt(BASE), 80)
  cabeçalho.writeBigUInt64LE(BigInt(BASE), 88)
  cabeçalho.writeBigUInt64LE(BigInt(tamanho), 96)
  cabeçalho.writeBigUInt64LE(BigInt(tamanho), 104)
  cabeçalho.writeBigUInt64LE(4096n, 112)
  return Buffer.concat([cabeçalho, código, dados])
}

const encerrar = código => Buffer.from([
  0xb8, 60, 0, 0, 0,
  0xbf, código, 0, 0, 0,
  0x0f, 0x05,
])

const código_de_escrita = (texto, descritor = 1, código_de_saída = 0) => {
  const dados = Buffer.from(texto, "utf8")
  if (!Number.isInteger(descritor) || (descritor !== 1 && descritor !== 2)) {
    throw new RangeError("Descritor de escrita nativa inválido")
  }
  if (!Number.isInteger(código_de_saída) || código_de_saída < 0 || código_de_saída > 255) {
    throw new RangeError("Código de encerramento nativo inválido")
  }
  if (dados.length > LIMITES_VALOR_NATIVO.EXECUTÁVEL) {
    throw new RangeError("Texto excede o limite do executável")
  }
  const código = Buffer.from([
    0x48, 0x8d, 0x35, 0, 0, 0, 0,
    0xba, 0, 0, 0, 0,
    0xb8, 1, 0, 0, 0,
    0xbf, 1, 0, 0, 0,
    0x0f, 0x05,
    0x48, 0x83, 0xf8, 0xfc,
    0x74, 0xee,
    0x48, 0x85, 0xc0,
    0x7e, 0x14,
    0x48, 0x01, 0xc6,
    0x48, 0x29, 0xc2,
    0x75, 0xe1,
    ...encerrar(código_de_saída),
    ...encerrar(1),
  ])
  código.writeInt32LE(código.length - 7, 3)
  código.writeUInt32LE(dados.length, 8)
  código.writeUInt8(descritor, 18)
  return Buffer.concat([código, dados])
}

const é_função = valor => valor?.função !== undefined
const texto_válido = texto => !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(texto)

const objeto_nativo = valor => {
  if (valor?.objeto !== undefined && valor.membros === undefined) return valor.objeto
  if (valor !== null
    && typeof valor === "object"
    && (Object.getPrototypeOf(valor) === Object.prototype || Object.getPrototypeOf(valor) === null)
    && valor.objeto === undefined
    && valor.função === undefined
    && valor.identificador === undefined
    && valor.aplicação === undefined
    && valor.operação === undefined
    && valor.membros === undefined
    && valor.número === undefined
    && valor.texto === undefined
    && valor.booleano === undefined) return valor
  return
}

export const é_valor_nativo = (valor, visitados = new Set(), profundidade = 0) => {
  if (profundidade > LIMITES_VALOR_NATIVO.PROFUNDIDADE) return false
  if (valor === undefined || valor === null) return true
  if (typeof valor === "string") return texto_válido(valor) && Buffer.byteLength(valor, "utf8") <= LIMITES_VALOR_NATIVO.TEXTO
  if (typeof valor === "boolean" || typeof valor === "number") return true
  if (typeof valor !== "object" || visitados.has(valor)) return false
  if (Object.getOwnPropertySymbols(valor).length > 0) return false
  visitados.add(valor)
  let válido
  if (é_função(valor)) válido = código_de_saída_constante(valor) !== undefined || escrita_constante(valor) !== undefined
  else if (Array.isArray(valor)) {
    válido = valor.length <= LIMITES_VALOR_NATIVO.LISTA
      && valor.every(item => é_valor_nativo(item, visitados, profundidade + 1))
  } else {
    const objeto = objeto_nativo(valor)
    if (objeto === undefined || objeto === null || typeof objeto !== "object"
      || (Object.getPrototypeOf(objeto) !== Object.prototype && Object.getPrototypeOf(objeto) !== null)
      || Object.getOwnPropertySymbols(objeto).length > 0) válido = false
    else {
      const propriedades = Object.keys(objeto)
      válido = propriedades.length <= LIMITES_VALOR_NATIVO.OBJETO
        && propriedades.every(chave => é_valor_nativo(chave, visitados, profundidade + 1)
          && é_valor_nativo(objeto[chave], visitados, profundidade + 1))
    }
  }
  visitados.delete(valor)
  return válido
}

const representar_em_memória = (valor, memória) => {
  const visitados = new WeakSet()

  const representar = (item, profundidade = 0) => {
    if (profundidade > LIMITES_VALOR_NATIVO.PROFUNDIDADE) {
      throw new RangeError("Profundidade de valor excede o limite nativo")
    }
    const referência = memória.alocar(ABI_VALOR_NATIVO.TAMANHO)
    const registro = Buffer.alloc(ABI_VALOR_NATIVO.TAMANHO)
    const concluir = resultado => {
      registro.writeBigUInt64LE(BigInt(resultado.tipo), ABI_VALOR_NATIVO.TIPO)
      memória.escrever(referência, registro)
      return { ...resultado, referência }
    }
    if (item === undefined) return concluir({ tipo: TIPOS_VALOR_NATIVOS.AUSENTE })
    if (item === null) return concluir({ tipo: TIPOS_VALOR_NATIVOS.NULO })
    if (typeof item === "boolean") {
      registro.writeBigUInt64LE(item ? 1n : 0n, ABI_VALOR_NATIVO.DADOS)
      return concluir({ tipo: TIPOS_VALOR_NATIVOS.BOOLEANO, valor: item })
    }
    if (typeof item === "number") {
      const representação = Buffer.allocUnsafe(8)
      representação.writeDoubleLE(item, 0)
      representação.copy(registro, ABI_VALOR_NATIVO.DADOS)
      return concluir({ tipo: TIPOS_VALOR_NATIVOS.NÚMERO, valor: item, bytes: representação })
    }
    if (typeof item === "string") {
      if (!texto_válido(item)) throw new TypeError("Texto não suportado pela representação nativa")
      const tamanho = Buffer.byteLength(item, "utf8")
      if (tamanho > LIMITES_VALOR_NATIVO.TEXTO) {
        throw new RangeError("Texto excede o limite nativo")
      }
      const dados = Buffer.from(item, "utf8")
      const dados_referência = memória.alocar(dados.length, 1)
      memória.escrever(dados_referência, dados)
      registro.writeBigUInt64LE(BigInt(dados_referência), ABI_VALOR_NATIVO.DADOS)
      registro.writeBigUInt64LE(BigInt(dados.length), ABI_VALOR_NATIVO.EXTRA)
      return concluir({ tipo: TIPOS_VALOR_NATIVOS.TEXTO, comprimento: dados.length, dados_referência, dados })
    }
    if (typeof item !== "object") {
      throw new TypeError("Tipo JavaScript não suportado pela representação nativa")
    }
    if (Object.getOwnPropertySymbols(item).length > 0) {
      throw new TypeError("Propriedade simbólica não suportada pela representação nativa")
    }
    if (visitados.has(item)) {
      throw new TypeError("Referência circular não suportada pela representação nativa")
    }
    visitados.add(item)
    try {
      if (é_função(item)) {
        const constante = código_de_saída_constante(item)
        const escrita = escrita_constante(item)
        if (constante === undefined && escrita === undefined) {
          throw new TypeError("Função não suportada pela representação nativa")
        }
        const código = constante !== undefined
          ? encerrar(constante)
          : código_de_escrita(escrita.texto, escrita.descritor)
        const código_referência = memória.alocar(código.length)
        memória.escrever(código_referência, código)
        registro.writeBigUInt64LE(BigInt(código_referência), ABI_VALOR_NATIVO.DADOS)
        registro.writeBigUInt64LE(ABI_VALOR_NATIVO.SEM_AMBIENTE, ABI_VALOR_NATIVO.EXTRA)
        return concluir({
          tipo: TIPOS_VALOR_NATIVOS.FUNÇÃO,
          representável: true,
          código_de_saída: constante,
          escrita,
          código_referência,
        })
      }
      if (Array.isArray(item)) {
        if (item.length > LIMITES_VALOR_NATIVO.LISTA) {
          throw new RangeError("Lista excede o limite nativo")
        }
        const elementos = Array.from(item, elemento => representar(elemento, profundidade + 1))
        const tamanho = elementos.length * 8
        if (!Number.isSafeInteger(tamanho)) {
          throw new RangeError("Lista excede o limite de tamanho nativo")
        }
        const dados_referência = memória.alocar(tamanho)
        elementos.forEach((elemento, índice) => {
          const dados = Buffer.alloc(8)
          dados.writeBigUInt64LE(BigInt(elemento.referência))
          memória.escrever(dados_referência + índice * 8, dados)
        })
        registro.writeBigUInt64LE(BigInt(dados_referência), ABI_VALOR_NATIVO.DADOS)
        registro.writeBigUInt64LE(BigInt(elementos.length), ABI_VALOR_NATIVO.EXTRA)
        return concluir({ tipo: TIPOS_VALOR_NATIVOS.LISTA, comprimento: elementos.length, dados_referência, elementos })
      }
      const objeto = objeto_nativo(item)
      if (objeto === undefined) {
        throw new TypeError("Valor simbólico não suportado pela representação nativa")
      }
      if (typeof objeto !== "object" || objeto === null
        || (Object.getPrototypeOf(objeto) !== Object.prototype && Object.getPrototypeOf(objeto) !== null)
        || Object.getOwnPropertySymbols(objeto).length > 0) {
        throw new TypeError("Objeto não suportado pela representação nativa")
      }
      const entradas = Object.entries(objeto)
      if (entradas.length > LIMITES_VALOR_NATIVO.OBJETO) {
        throw new RangeError("Objeto excede o limite nativo")
      }
      const propriedades = entradas.map(([chave, elemento]) => {
        const texto = representar(chave, profundidade + 1)
        return {
          chave,
          chave_referência: texto.referência,
          chave_dados: texto.dados,
          valor: representar(elemento, profundidade + 1),
        }
      })
      const tamanho = propriedades.length * 16
      if (!Number.isSafeInteger(tamanho)) {
        throw new RangeError("Objeto excede o limite de tamanho nativo")
      }
      const dados_referência = memória.alocar(tamanho)
      propriedades.forEach((propriedade, índice) => {
        const dados = Buffer.alloc(16)
        dados.writeBigUInt64LE(BigInt(propriedade.chave_referência), 0)
        dados.writeBigUInt64LE(BigInt(propriedade.valor.referência), 8)
        memória.escrever(dados_referência + índice * 16, dados)
      })
      registro.writeBigUInt64LE(BigInt(dados_referência), ABI_VALOR_NATIVO.DADOS)
      registro.writeBigUInt64LE(BigInt(propriedades.length), ABI_VALOR_NATIVO.EXTRA)
      return concluir({ tipo: TIPOS_VALOR_NATIVOS.OBJETO, comprimento: propriedades.length, dados_referência, propriedades })
    } finally {
      visitados.delete(item)
    }
  }

  return representar(valor)
}

export const representar_valor_nativo = (valor, limite = LIMITES_VALOR_NATIVO.MEMÓRIA) => {
  const memória = new MemóriaNativa(limite)
  const representação = representar_em_memória(valor, memória)
  Object.defineProperty(representação, "memória", {
    enumerable: false,
    value: memória,
  })
  return representação
}

export const ler_valor_nativo = (memória, referência) => {
  if (!(memória instanceof MemóriaNativa) || !Number.isSafeInteger(referência)
    || referência < 0 || referência % 8 !== 0
    || referência + ABI_VALOR_NATIVO.TAMANHO > memória.posição) {
    throw new ErroDeAlocaçãoNativa("Registro nativo inválido")
  }
  const registro = memória.ler(referência, ABI_VALOR_NATIVO.TAMANHO)
  const tipo = Number(registro.readBigUInt64LE(ABI_VALOR_NATIVO.TIPO))
  if (!Object.values(TIPOS_VALOR_NATIVOS).includes(tipo)) throw new TypeError("Tag nativa inválida")
  const dados = registro.readBigUInt64LE(ABI_VALOR_NATIVO.DADOS)
  const extra = registro.readBigUInt64LE(ABI_VALOR_NATIVO.EXTRA)
  if (tipo === TIPOS_VALOR_NATIVOS.NÚMERO) return { tipo, valor: registro.readDoubleLE(ABI_VALOR_NATIVO.DADOS) }
  if (tipo === TIPOS_VALOR_NATIVOS.BOOLEANO) {
    if (dados > 1n) throw new TypeError("Booleano nativo inválido")
    return { tipo, valor: dados === 1n }
  }
  if (tipo === TIPOS_VALOR_NATIVOS.AUSENTE || tipo === TIPOS_VALOR_NATIVOS.NULO) return { tipo }
  return { tipo, dados, extra }
}

const código_de_saída_constante = valor => {
  if (valor.função === null || typeof valor.função !== "object") return
  const { parâmetro, corpo } = valor.função
  if (typeof parâmetro !== "string" || !Array.isArray(corpo) || corpo.length < 3) return
  const estado = corpo[0]?.aplicação
  if (estado?.função?.identificador !== parâmetro || estado.argumento !== 0) return
  if (corpo.length !== 3 || corpo[1] !== 60) return
  if (!Number.isInteger(corpo[2]) || corpo[2] < 0 || corpo[2] > 255) return
  return corpo[2]
}

const escrita_constante = valor => {
  if (valor.função === null || typeof valor.função !== "object") return
  const { parâmetro, corpo } = valor.função
  if (typeof parâmetro !== "string" || !Array.isArray(corpo) || corpo.length !== 4) return
  const estado = corpo[0]?.aplicação
  if (estado?.função?.identificador !== parâmetro || estado.argumento !== 0) return
  if (corpo[1] !== 1) return
  if (corpo[2] !== 1 && corpo[2] !== 2) return
  if (typeof corpo[3] !== "string" || !texto_válido(corpo[3])
    || Buffer.byteLength(corpo[3], "utf8") > LIMITES_VALOR_NATIVO.TEXTO) return
  return { texto: corpo[3], descritor: corpo[2] }
}

const texto_do_número = número => {
  if (Object.is(número, -0)) return "-0"
  return String(número)
}

export const formatar_valor_nativo = valor => {
  if (valor === undefined) return "undefined"
  if (valor === null) return "null"
  if (typeof valor === "number") return texto_do_número(valor)
  if (typeof valor === "boolean") return String(valor)
  if (typeof valor === "string") return valor
  if (Array.isArray(valor)) {
    return valor.map(item => item === null ? "null"
      : item === undefined ? ""
        : typeof item === "string" ? item
          : typeof item === "number" ? texto_do_número(item)
            : typeof item === "boolean" ? String(item)
              : Array.isArray(item) ? formatar_valor_nativo(item)
                : "{}").join(",")
  }
  if (valor?.objeto !== undefined && valor.membros === undefined) {
    return JSON.stringify(valor.objeto)
  }
  if (valor?.função !== undefined) return "[função]"
  if (typeof valor === "object") return "{}"
  return String(valor)
}

export const valor_para_representação_nativa = valor =>
  representar_valor_nativo(valor)

export const representar_valor_linux_x86_64 = valor =>
  representar_valor_nativo(valor)

export const obter_valor_nativo = (valor, chave) => {
  if (typeof valor === "string") {
    if (Number.isInteger(chave) && chave >= 0 && chave < valor.length) return valor[chave]
    return undefined
  }
  if (Array.isArray(valor)) {
    if (Number.isInteger(chave) && chave >= 0 && chave < valor.length) return valor[chave]
    return undefined
  }
  const objeto = objeto_nativo(valor)
  if (objeto !== undefined) {
    if (typeof chave !== "string") return undefined
    return Object.hasOwn(objeto, chave) ? objeto[chave] : undefined
  }
  return undefined
}

export const aplicar_valor_nativo = (valor, argumento) =>
  obter_valor_nativo(valor, argumento)

export const valor_para_linux_x86_64 = valor => {
  const representação = representar_valor_nativo(valor)
  const memória = representação.memória
  const saída = representação.tipo === TIPOS_VALOR_NATIVOS.FUNÇÃO
    ? undefined
    : representar_em_memória(`${formatar_valor_nativo(valor)}\n`, memória)
  const instruções = []
  const emitir = (...bytes) => instruções.push(...bytes)
  emitir(0x48, 0x8d, 0x1d, 0, 0, 0, 0) // arena em rbx
  emitir(0x48, 0x8d, 0x83, 0, 0, 0, 0) // valor raiz em rax
  emitir(0x48, 0x83, 0x38, TIPOS_VALOR_NATIVOS.FUNÇÃO)
  emitir(0x74, 0)
  const salto_função = instruções.length - 1
  emitir(0x48, 0x8d, 0x83, 0, 0, 0, 0)
  const deslocamento_saída = instruções.length - 4
  emitir(0x48, 0x8b, 0x70, 8, 0x48, 0x01, 0xde) // endereço do texto
  emitir(0x48, 0x8b, 0x50, 16) // comprimento em bytes
  const laço = instruções.length
  emitir(0xb8, 1, 0, 0, 0, 0xbf, 1, 0, 0, 0, 0x0f, 0x05)
  emitir(0x48, 0x83, 0xf8, 0xfc, 0x74, 0)
  const salto_interrompido = instruções.length - 1
  emitir(0x48, 0x85, 0xc0, 0x7e, 0)
  const salto_erro = instruções.length - 1
  emitir(0x48, 0x01, 0xc6, 0x48, 0x29, 0xc2, 0x75, 0)
  const salto_restante = instruções.length - 1
  emitir(...encerrar(0))
  const erro = instruções.length
  emitir(...encerrar(1))
  const função = instruções.length
  emitir(0x48, 0x8b, 0x50, 16, 0x48, 0x8b, 0x40, 8, 0x48, 0x01, 0xd8, 0xff, 0xe0)
  while ((INÍCIO_CÓDIGO + instruções.length) % 8 !== 0) emitir(0x90)
  instruções[salto_função] = função - salto_função - 1
  instruções[salto_interrompido] = (laço - salto_interrompido - 1) & 0xff
  instruções[salto_erro] = erro - salto_erro - 1
  instruções[salto_restante] = (laço - salto_restante - 1) & 0xff
  const código = Buffer.from(instruções)
  código.writeInt32LE(código.length - 7, 3)
  código.writeInt32LE(representação.referência, 10)
  código.writeInt32LE(saída?.referência ?? 0, deslocamento_saída)
  const dados_nativos = memória.dados.subarray(0, memória.posição)
  return elf(código, dados_nativos)
}
