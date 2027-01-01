import { strict as assert } from "node:assert"
import { chmodSync, closeSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { avaliar } from "../fonte/módulo.js"
import {
  ErroDeAlocaçãoNativa,
  LIMITES_VALOR_NATIVO,
  MemóriaNativa,
  TIPOS_VALOR_NATIVOS,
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
