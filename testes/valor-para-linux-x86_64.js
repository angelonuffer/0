import { strict as assert } from "node:assert"
import { chmodSync, closeSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { avaliar } from "../fonte/módulo.js"
import { valor_para_linux_x86_64 } from "../fonte/valor-para-linux-x86_64.js"

const verificar = ({ fonte, stdout, status }) => {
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
    assert.equal(resultado.stderr, "")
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
    { fonte: "mensagem => [mensagem 0 ; 60 ; 7]", stdout: "", status: 7 },
    { fonte: "mensagem => [mensagem 0 ; 60 ; 0]", stdout: "", status: 0 },
  ].map(argumento => ({ função: verificar, argumento, retorno_esperado: true })),
  { função: verificar_erro_de_escrita, retorno_esperado: true },
  {
    função: () => {
      assert.throws(() => valor_para_linux_x86_64(avaliar('mensagem => [mensagem 0 ; 1 ; 1 ; "olá"]')), /não suportada/)
      assert.throws(() => valor_para_linux_x86_64(() => { throw new Error("não executar") }), /não suportado/)
      return true
    },
    retorno_esperado: true,
  },
]
