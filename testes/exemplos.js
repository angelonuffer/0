import { strict as assert } from "node:assert"
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { avaliar } from "../fonte/módulo.js"
import { valor_para_linux_x86_64 } from "../fonte/valor-para-linux-x86_64.js"

const exemplos = [
  { arquivo: "numero.0", stdout: "42\n", status: 0 },
  { arquivo: "texto.0", stdout: "Olá, mundo!\n", status: 0 },
  { arquivo: "lista.0", stdout: "1,x\n", status: 0 },
  { arquivo: "objeto.0", stdout: '{"resposta":42}\n', status: 0 },
  { arquivo: "saida.0", stdout: "Olá pelo Linux x86_64!", status: 0 },
  { arquivo: "status.0", stdout: "", status: 7 },
]

const verificar_exemplo = ({ arquivo, stdout, status }) => {
  const caminho_arquivo = new URL(`../exemplos/${arquivo}`, import.meta.url).pathname
  const código = readFileSync(caminho_arquivo, "utf8")
  const binário = valor_para_linux_x86_64(avaliar(código, caminho_arquivo))
  assert.equal(binário.subarray(0, 4).toString("hex"), "7f454c46")

  if (process.platform !== "linux" || process.arch !== "x64") return true

  const diretório = mkdtempSync(join(tmpdir(), "0-exemplo-"))
  try {
    const caminho = join(diretório, arquivo.replace(/\.0$/, ""))
    writeFileSync(caminho, binário)
    chmodSync(caminho, 0o755)
    const resultado = spawnSync(caminho, [], { encoding: "utf8", timeout: 5000 })
    if (resultado.error) throw resultado.error
    assert.equal(resultado.signal, null)
    assert.equal(resultado.stdout, stdout)
    assert.equal(resultado.status, status)
    return true
  } finally {
    rmSync(diretório, { recursive: true, force: true })
  }
}

export default exemplos.map(argumento => ({
  função: verificar_exemplo,
  argumento,
  retorno_esperado: true,
}))
