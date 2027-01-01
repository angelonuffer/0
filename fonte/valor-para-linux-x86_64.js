const BASE = 0x400000
const INÍCIO_CÓDIGO = 64 + 56

const elf = (código, dados = Buffer.alloc(0)) => {
  const tamanho = INÍCIO_CÓDIGO + código.length + dados.length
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

const escrever = texto => {
  const dados = Buffer.from(texto, "utf8")
  if (dados.length > 0x7fffffff) throw new RangeError("Texto excede o limite do executável")
  const código = Buffer.from([
    0x48, 0x8d, 0x35, 0, 0, 0, 0, // lea rsi, [rip + dados]
    0xba, 0, 0, 0, 0, // mov edx, tamanho
    0xb8, 1, 0, 0, 0, // nova tentativa de write
    0xbf, 1, 0, 0, 0,
    0x0f, 0x05,
    0x48, 0x83, 0xf8, 0xfc, // EINTR
    0x74, 0xee,
    0x48, 0x85, 0xc0,
    0x7e, 0x14,
    0x48, 0x01, 0xc6,
    0x48, 0x29, 0xc2,
    0x75, 0xe1,
    ...encerrar(0),
    ...encerrar(1),
  ])
  código.writeInt32LE(código.length - 7, 3)
  código.writeUInt32LE(dados.length, 8)
  return elf(código, dados)
}

const é_valor_concreto = (valor, visitados = new Set()) => {
  if (typeof valor === "string" || typeof valor === "boolean" || typeof valor === "number") return true
  if (valor === null || typeof valor !== "object" || visitados.has(valor)) return false
  visitados.add(valor)
  let válido
  if (Array.isArray(valor)) válido = valor.every(item => é_valor_concreto(item, visitados))
  else if (valor.objeto !== undefined && valor.membros === undefined) {
    válido = Object.values(valor.objeto).every(item => é_valor_concreto(item, visitados))
  } else válido = false
  visitados.delete(valor)
  return válido
}

const código_de_saída_constante = valor => {
  const { parâmetro, corpo } = valor.função
  if (typeof parâmetro !== "string" || !Array.isArray(corpo) || corpo.length < 3) return
  const estado = corpo[0]?.aplicação
  if (estado?.função?.identificador !== parâmetro || estado.argumento !== 0) return
  if (corpo.length !== 3 || corpo[1] !== 60) return
  if (!Number.isInteger(corpo[2]) || corpo[2] < 0 || corpo[2] > 255) return
  return corpo[2]
}

export const valor_para_linux_x86_64 = valor => {
  if (valor?.função !== undefined) {
    const código = código_de_saída_constante(valor)
    if (código !== undefined) return elf(encerrar(código))
    throw new Error("Função não suportada pelo gerador Linux x86_64")
  }
  if (!é_valor_concreto(valor)) throw new Error("Valor não suportado pelo gerador Linux x86_64")
  return escrever(`${valor}\n`)
}
