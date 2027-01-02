import { strict as assert } from "node:assert"
import { chmodSync, closeSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { avaliar } from "../fonte/módulo.js"
import {
  ABI_VALOR_NATIVO,
  ErroDeAlocaçãoNativa,
  LIMITES_VALOR_NATIVO,
  MemóriaNativa,
  TIPOS_VALOR_NATIVOS,
  é_valor_nativo,
  ler_valor_nativo,
  representar_valor_nativo,
  valor_para_linux_x86_64,
  obter_valor_nativo,
} from "../fonte/valor-para-linux-x86_64.js"

const verificar = ({ fonte, stdout, stderr = "", status }) => {
  const binário = valor_para_linux_x86_64(avaliar(fonte))
  assert.equal(binário.subarray(0, 4).toString("hex"), "7f454c46")
  assert.equal(binário[4], 2)
  assert.equal(binário.readUInt16LE(18), 62)
  assert.equal(binário.readBigUInt64LE(32), 64n)
  assert.equal(binário.readUInt32LE(64), 1)
  assert.equal(binário.readBigUInt64LE(96), BigInt(binário.length))
  if (process.platform !== "linux" || process.arch !== "x64") return true

  const diretório = mkdtempSync(join(tmpdir(), "0-linux-"))
  try {
    const caminho = join(diretório, "programa")
    writeFileSync(caminho, binário)
    chmodSync(caminho, 0o755)
    const resultado = spawnSync(caminho, [], { encoding: "utf8", timeout: 5000 })
    if (resultado.error) throw resultado.error
    assert.equal(resultado.signal, null)
    assert.equal(resultado.stdout, stdout)
    assert.equal(resultado.stderr, stderr)
    assert.equal(resultado.status, status)
    return true
  } finally {
    rmSync(diretório, { recursive: true, force: true })
  }
}

const verificar_erro_de_escrita = () => {
  if (process.platform !== "linux" || process.arch !== "x64") return true
  const diretório = mkdtempSync(join(tmpdir(), "0-linux-"))
  try {
    const caminho = join(diretório, "programa")
    writeFileSync(caminho, valor_para_linux_x86_64(avaliar('"olá"')), { mode: 0o755 })
    const descritor = openSync("/dev/null", "r")
    try {
      const resultado = spawnSync(caminho, [], { stdio: ["ignore", descritor, "pipe"], timeout: 5000 })
      if (resultado.error) throw resultado.error
      assert.equal(resultado.status, 1)
      return true
    } finally {
      closeSync(descritor)
    }
  } finally {
    rmSync(diretório, { recursive: true, force: true })
  }
}

export default [
  ...[
    { fonte: "7", stdout: "7\n", status: 0 },
    { fonte: '"olá"', stdout: "olá\n", status: 0 },
    { fonte: `"${"x".repeat(131072)}"`, stdout: `${"x".repeat(131072)}\n`, status: 0 },
    { fonte: "[1; \"x\"]", stdout: "1,x\n", status: 0 },
    { fonte: '{ "a": 1 }', stdout: '{"a":1}\n', status: 0 },
    { fonte: "mensagem => [mensagem 0 ; 60 ; 7]", stdout: "", status: 7 },
    { fonte: "mensagem => [mensagem 0 ; 60 ; 0]", stdout: "", status: 0 },
    { fonte: 'mensagem => [mensagem 0 ; 1 ; 1 ; "olá"]', stdout: "olá", status: 0 },
    { fonte: 'mensagem => [mensagem 0 ; 1 ; 2 ; "erro"]', stdout: "", stderr: "erro", status: 0 },
  ].map(argumento => ({ função: verificar, argumento, retorno_esperado: true })),
  { função: verificar_erro_de_escrita, retorno_esperado: true },
  {
    função: () => {
      for (const [valor, tipo] of [
        [undefined, TIPOS_VALOR_NATIVOS.AUSENTE],
        [null, TIPOS_VALOR_NATIVOS.NULO],
        [true, TIPOS_VALOR_NATIVOS.BOOLEANO],
        [false, TIPOS_VALOR_NATIVOS.BOOLEANO],
        [NaN, TIPOS_VALOR_NATIVOS.NÚMERO],
        [Infinity, TIPOS_VALOR_NATIVOS.NÚMERO],
        [-Infinity, TIPOS_VALOR_NATIVOS.NÚMERO],
        [-0, TIPOS_VALOR_NATIVOS.NÚMERO],
      ]) {
        const representação = representar_valor_nativo(valor)
        const registro = ler_valor_nativo(representação.memória, representação.referência)
        assert.equal(registro.tipo, tipo)
        if (typeof valor === "number" || typeof valor === "boolean") assert.ok(Object.is(registro.valor, valor))
      }

      const representação = representar_valor_nativo({ objeto: { "á\0": [undefined, null, "olá"] } })
      const { memória, referência } = representação
      const objeto = ler_valor_nativo(memória, referência)
      assert.equal(objeto.tipo, TIPOS_VALOR_NATIVOS.OBJETO)
      assert.equal(objeto.extra, 1n)
      const entrada = memória.ler(Number(objeto.dados), 16)
      const chave = ler_valor_nativo(memória, Number(entrada.readBigUInt64LE(0)))
      assert.equal(chave.tipo, TIPOS_VALOR_NATIVOS.TEXTO)
      assert.equal(memória.ler(Number(chave.dados), Number(chave.extra)).toString(), "á\0")
      const lista = ler_valor_nativo(memória, Number(entrada.readBigUInt64LE(8)))
      assert.equal(lista.tipo, TIPOS_VALOR_NATIVOS.LISTA)
      assert.equal(lista.extra, 3n)
      const elementos = memória.ler(Number(lista.dados), 24)
      const ler_elemento = índice => ler_valor_nativo(memória, Number(elementos.readBigUInt64LE(índice * 8)))
      assert.equal(ler_elemento(0).tipo, TIPOS_VALOR_NATIVOS.AUSENTE)
      assert.equal(ler_elemento(1).tipo, TIPOS_VALOR_NATIVOS.NULO)
      const texto = ler_elemento(2)
      assert.equal(texto.tipo, TIPOS_VALOR_NATIVOS.TEXTO)
      assert.equal(memória.ler(Number(texto.dados), Number(texto.extra)).toString(), "olá")
      const função = representar_valor_nativo(avaliar("mensagem => [mensagem 0 ; 60 ; 7]"))
      const registro_função = ler_valor_nativo(função.memória, função.referência)
      assert.equal(registro_função.tipo, TIPOS_VALOR_NATIVOS.FUNÇÃO)
      assert.equal(registro_função.extra, ABI_VALOR_NATIVO.SEM_AMBIENTE)
      assert.equal(função.memória.ler(Number(registro_função.dados), 1)[0], 0xb8)
      assert.throws(() => ler_valor_nativo(memória, memória.posição), ErroDeAlocaçãoNativa)
      for (const valor of [Symbol(), 1n, new Date(), "\ud800", { identificador: "x" }, { função: null }, avaliar("x => x"), { [Symbol()]: 1 }]) {
        assert.equal(é_valor_nativo(valor), false)
        assert.throws(() => representar_valor_nativo(valor), /não suportad/)
        assert.throws(() => valor_para_linux_x86_64(valor), /não suportad/)
      }
      return true
    },
    retorno_esperado: true,
  },
  {
    função: () => {
      if (process.platform !== "linux" || process.arch !== "x64") return true
      const executar = binário => {
        const diretório = mkdtempSync(join(tmpdir(), "0-abi-"))
        try {
          const caminho = join(diretório, "programa")
          writeFileSync(caminho, binário, { mode: 0o755 })
          const resultado = spawnSync(caminho, [], { encoding: "utf8", timeout: 5000 })
          if (resultado.error) throw resultado.error
          return resultado
        } finally {
          rmSync(diretório, { recursive: true, force: true })
        }
      }
      const binário = valor_para_linux_x86_64("original")
      const código = 120
      const arena = código + 7 + binário.readInt32LE(código + 3)
      assert.equal(arena % 8, 0)
      const saída = arena + binário.readInt32LE(código + 23)
      const dados = arena + Number(binário.readBigUInt64LE(saída + ABI_VALOR_NATIVO.DADOS))
      binário.write("alterado\n", dados)
      binário.writeBigUInt64LE(9n, saída + ABI_VALOR_NATIVO.EXTRA)
      assert.equal(executar(binário).stdout, "alterado\n")

      const binário_função = valor_para_linux_x86_64(avaliar("mensagem => [mensagem 0 ; 60 ; 7]"))
      const arena_função = código + 7 + binário_função.readInt32LE(código + 3)
      const entrada = arena_função + Number(binário_função.readBigUInt64LE(arena_função + ABI_VALOR_NATIVO.DADOS))
      binário_função[entrada + 6] = 12
      assert.equal(executar(binário_função).status, 12)
      return true
    },
    retorno_esperado: true,
  },
  {
    função: () => {
      assert.throws(() => valor_para_linux_x86_64(() => { throw new Error("não executar") }), /não suportado/)
      assert.equal(TIPOS_VALOR_NATIVOS.AUSENTE, 0)
      assert.equal(TIPOS_VALOR_NATIVOS.NÚMERO, 3)
      assert.equal(representar_valor_nativo(undefined).tipo, TIPOS_VALOR_NATIVOS.AUSENTE)
      assert.equal(representar_valor_nativo(null).tipo, TIPOS_VALOR_NATIVOS.NULO)
      assert.equal(representar_valor_nativo(true).tipo, TIPOS_VALOR_NATIVOS.BOOLEANO)
      assert.equal(representar_valor_nativo(false).tipo, TIPOS_VALOR_NATIVOS.BOOLEANO)
      assert.ok(Number.isNaN(representar_valor_nativo(NaN).valor))
      assert.equal(representar_valor_nativo({ a: 1 }).tipo, TIPOS_VALOR_NATIVOS.OBJETO)
      assert.equal(representar_valor_nativo([1, "x"]).tipo, TIPOS_VALOR_NATIVOS.LISTA)
      assert.equal(obter_valor_nativo([1, "x"], 1), "x")
      assert.equal(obter_valor_nativo([1, "x"], 2), undefined)
      assert.equal(obter_valor_nativo({ a: 1 }, "a"), 1)
      assert.equal(obter_valor_nativo({ a: 1 }, "b"), undefined)
      assert.equal(obter_valor_nativo("Olá", 1), "l")
      assert.throws(() => representar_valor_nativo({ a: { b: 1 } }, 8), ErroDeAlocaçãoNativa)
      const memória = new MemóriaNativa(16)
      assert.equal(memória.alocar(8), 0)
      assert.equal(memória.alocar(8), 8)
      assert.throws(() => memória.alocar(1), ErroDeAlocaçãoNativa)
      assert.throws(() => memória.alocar(1, 3), ErroDeAlocaçãoNativa)
      const alinhada = new MemóriaNativa(32)
      assert.equal(alinhada.alocar(1), 0)
      assert.equal(alinhada.alocar(1), 8)
      alinhada.escrever(8, Buffer.from([42]))
      assert.equal(alinhada.ler(8, 1)[0], 42)
      assert.throws(() => alinhada.ler(31, 2), ErroDeAlocaçãoNativa)
      const aninhado = representar_valor_nativo({
        lista: [1, "x", { ativo: true, vazio: null }],
      })
      assert.equal(aninhado.tipo, TIPOS_VALOR_NATIVOS.OBJETO)
      assert.equal(aninhado.referência % 8, 0)
      assert.equal(aninhado.propriedades[0].valor.referência % 8, 0)
      assert.throws(() => representar_valor_nativo([1], 1), ErroDeAlocaçãoNativa)
      assert.throws(() => representar_valor_nativo("a".repeat(LIMITES_VALOR_NATIVO.TEXTO + 1)), RangeError)
      assert.throws(() => representar_valor_nativo(Array(LIMITES_VALOR_NATIVO.LISTA + 1).fill(0)), RangeError)
      assert.throws(() => representar_valor_nativo(Object.fromEntries(
        Array.from({ length: LIMITES_VALOR_NATIVO.OBJETO + 1 }, (_, índice) => [`k${índice}`, 0]),
      )), RangeError)
      const circular = []
      circular.push(circular)
      assert.throws(() => representar_valor_nativo(circular), TypeError)
      assert.equal(LIMITES_VALOR_NATIVO.PROFUNDIDADE, 256)
      return true
    },
    retorno_esperado: true,
  },
]
