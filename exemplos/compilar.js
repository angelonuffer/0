#! /usr/bin/env node

import { chmodSync, readdirSync, writeFileSync } from "node:fs"
import { basename, dirname, extname, join, resolve } from "node:path"
import { executar_arquivo_síncrono } from "../fonte/módulo.js"
import { valor_para_linux_x86_64 } from "../fonte/valor-para-linux-x86_64.js"

const diretório_exemplos = resolve(new URL(".", import.meta.url).pathname)

const compilar = (entrada, saída) => {
  const caminho_entrada = resolve(entrada)
  const caminho_saída = resolve(saída ?? join(
    dirname(caminho_entrada),
    basename(caminho_entrada, extname(caminho_entrada)),
  ))
  const valor = executar_arquivo_síncrono(caminho_entrada)
  writeFileSync(caminho_saída, valor_para_linux_x86_64(valor), { mode: 0o755 })
  chmodSync(caminho_saída, 0o755)
  process.stdout.write(`${caminho_saída}\n`)
}

const argumentos = process.argv.slice(2)

if (argumentos.length === 0) {
  for (const nome of readdirSync(diretório_exemplos).filter(nome => extname(nome) === ".0")) {
    const entrada = join(diretório_exemplos, nome)
    compilar(entrada)
  }
} else if (argumentos.length <= 2) {
  compilar(argumentos[0], argumentos[1])
} else {
  process.stderr.write("Uso: node exemplos/compilar.js [arquivo.0 [destino]]\n")
  process.exitCode = 1
}
