import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSync } from "node:child_process"
import { bloco } from "./comum.js"

const cli = fileURLToPath(new URL("../fonte/cli.js", import.meta.url))

const executar = código => {
  const diretório = mkdtempSync(join(tmpdir(), "0-teste-cli-"))
  const arquivo = join(diretório, "módulo.0")
  writeFileSync(arquivo, código)
  try {
    const resultado = spawnSync(process.execPath, [cli, arquivo], {
      encoding: "utf8",
    })
    return {
      status: resultado.status,
      stdout: resultado.stdout,
      stderr: resultado.stderr,
    }
  } finally {
    rmSync(diretório, { recursive: true, force: true })
  }
}

export default [
  {
    função: executar,
    argumento: bloco(`
      mensagem =>
        | mensagem 1 == 0 => [mensagem 0 ; 1 ; 1 ; "olá"]
        [mensagem 0 ; 60 ; 0]
    `),
    retorno_esperado: {
      status: 0,
      stdout: "olá",
      stderr: "",
    },
  },
  {
    função: executar,
    argumento: "mensagem => [mensagem 0 ; 60 ; 7]",
    retorno_esperado: {
      status: 7,
      stdout: "",
      stderr: "",
    },
  },
]
