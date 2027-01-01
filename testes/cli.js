import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSync } from "node:child_process"
import { bloco } from "./comum.js"

const cli = fileURLToPath(new URL("../fonte/cli.js", import.meta.url))

const executar = (código, entrada) => {
  const diretório = mkdtempSync(join(tmpdir(), "0-teste-cli-"))
  const arquivo = join(diretório, "módulo.0")
  writeFileSync(arquivo, código)
  try {
    const resultado = spawnSync(process.execPath, [cli, arquivo], {
      encoding: "utf8",
      input: entrada,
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
  {
    função: executar,
    argumento: bloco(`
      mensagem =>
        | mensagem 1 == 0 => [mensagem 0 ; 1 ; 2 ; "erro"]
        [mensagem 0 ; 60 ; 0]
    `),
    retorno_esperado: {
      status: 0,
      stdout: "",
      stderr: "erro",
    },
  },
  ...["", "primeira\nsegunda"].map(entrada => ({
    função: ({ código, entrada }) => executar(código, entrada),
    argumento: {
      entrada,
      código: bloco(`
        mensagem =>
          | (mensagem 0 "etapa" ?? 0) == 2 => [mensagem 0 ; 60 ; 0]
          | (mensagem 0 "etapa" ?? 0) == 1 => [{ ...mensagem 0 ; etapa: 2 } ; 1 ; 1 ; mensagem 2]
          [{ ...mensagem 0 ; etapa: 1 } ; 0 ; 0]
      `),
    },
    retorno_esperado: {
      status: 0,
      stdout: entrada,
      stderr: "",
    },
  })),
  {
    função: executar,
    argumento: "mensagem => [mensagem 0 ; 60]",
    retorno_esperado: {
      status: 1,
      stdout: "",
      stderr: "A chamada de encerramento exige um código inteiro entre 0 e 255\n",
    },
  },
  {
    função: executar,
    argumento: 'mensagem => [mensagem 0 ; 60 ; "7"]',
    retorno_esperado: {
      status: 1,
      stdout: "",
      stderr: "A chamada de encerramento exige um código inteiro entre 0 e 255\n",
    },
  },
  {
    função: executar,
    argumento: "mensagem => [mensagem 0 ; 99]",
    retorno_esperado: {
      status: 1,
      stdout: "",
      stderr: "Chamada desconhecida: 99\n",
    },
  },
]
