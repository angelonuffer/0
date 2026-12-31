import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { writeFileSync } from "node:fs"
import mock_fs from "mock-fs"
import { bloco, teste } from "./comum.js"
import { avaliar, executar_arquivo, executar_arquivo_síncrono } from "../fonte/módulo.js"

const arquivo = fileURLToPath(import.meta.url)
const diretório = dirname(arquivo)

const executar_com_fs_mockado = async código => {
  mock_fs({
    [diretório]: {
      "módulo.0": código,
      "biblioteca.0": "$ unused = 1 / 0\nx => x + 1",
      submódulos: {
        "b.0": '$ incremento = @ "c.0"\nincremento',
        "c.0": "x => x + 1",
        "b-pai.0": '$ incremento = @ "../biblioteca.0"\nincremento',
      },
    },
  })
  try {
    return await executar_arquivo(join(diretório, "módulo.0"))
  } finally {
    mock_fs.restore()
  }
}

export default [
  {
    função: async () => {
      const a = join(diretório, "ciclo-a.0")
      const b = join(diretório, "ciclo-b.0")
      mock_fs({
        [diretório]: {
          "ciclo-a.0": '@ "./ciclo-b"',
          "ciclo-b.0": '@ "./sub/../ciclo-a.0"',
        },
      })
      try {
        const mensagens = []
        for (const executar of [
          () => executar_arquivo(a),
          () => executar_arquivo_síncrono(a),
          () => avaliar('@ "./ciclo-b"', a),
        ]) {
          try { await executar() } catch (erro) { mensagens.push(erro.message) }
        }
        writeFileSync(b, "21")
        const recuperado = await executar_arquivo(a)
        writeFileSync(a, '$ x = @ "./ciclo-b"\n$ y = @ "./ciclo-b"\nx + y')
        return [...mensagens, recuperado, await executar_arquivo(a)]
      } finally {
        mock_fs.restore()
      }
    },
    argumento: undefined,
    retorno_esperado: [
      ...Array(3).fill(`Dependência circular de módulos: ${join(diretório, "ciclo-a.0")} -> ${join(diretório, "ciclo-b.0")} -> ${join(diretório, "ciclo-a.0")}`),
      21,
      42,
    ],
  },
  {
    função: async () => {
      const a = "https://ciclo.exemplo/pasta/a.0"
      const b = "https://ciclo.exemplo/b.0"
      const módulos = new Map([
        [a, '@ "../b"'],
        [b, '@ "./pasta/a.0"'],
        ["https://ciclo.exemplo/ok.0", "42"],
      ])
      const fetch_original = globalThis.fetch
      globalThis.fetch = async url => ({
        ok: módulos.has(String(url)),
        status: módulos.has(String(url)) ? 200 : 404,
        statusText: módulos.has(String(url)) ? "OK" : "Not Found",
        text: async () => módulos.get(String(url)),
      })
      mock_fs({})
      try {
        const mensagens = []
        for (let i = 0; i < 2; i++) {
          try { await executar_arquivo(a) } catch (erro) { mensagens.push(erro.message) }
        }
        return [...mensagens, await executar_arquivo("https://ciclo.exemplo/ok.0")]
      } finally {
        mock_fs.restore()
        globalThis.fetch = fetch_original
      }
    },
    argumento: undefined,
    retorno_esperado: [
      ...Array(2).fill("Dependência circular de módulos: https://ciclo.exemplo/pasta/a.0 -> https://ciclo.exemplo/b.0 -> https://ciclo.exemplo/pasta/a.0"),
      42,
    ],
  },
  {
    função: async () => {
      try {
        await executar_com_fs_mockado('[ 1 ] 2')
      } catch (erro) {
        return erro.message
      }
    },
    argumento: undefined,
    retorno_esperado: `Módulo ${join(diretório, "módulo.0")}: Índice fora dos limites para lista: número (2). AST: {"aplicação":{"função":{"lista":[{"número":"1"}]},"argumento":{"número":"2"}}}`,
  },
  {
    função: async () => {
      const fetch_original = globalThis.fetch
      const módulos = new Map([
        ["https://exemplo.com/pasta/a.0", '$ valor = @ "b.0"\nvalor 3'],
        ["https://exemplo.com/pasta/b.0", '$ valor = @ "../c.0"\nvalor'],
        ["https://exemplo.com/c.0", "x => x + 1"],
        ["https://exemplo.com/direto.0", '$ valor = @ "https://exemplo.com/c.0"\nvalor 5'],
      ])
      globalThis.fetch = async url => {
        const texto = módulos.get(String(url))
        return {
          ok: texto !== undefined,
          status: texto !== undefined ? 200 : 404,
          statusText: texto !== undefined ? "OK" : "Not Found",
          text: async () => texto,
        }
      }
      try {
        const relativo = await executar_arquivo("https://exemplo.com/pasta/a.0")
        const direto = await executar_arquivo("https://exemplo.com/direto.0")
        return [relativo, direto]
      } finally {
        globalThis.fetch = fetch_original
      }
    },
    argumento: undefined,
    retorno_esperado: [4, 6],
  },
  {
    função: async () => {
      const biblioteca = await executar_com_fs_mockado(bloco(`
        $ biblioteca = @"biblioteca"
        biblioteca 4
      `))
      const incremento = await executar_com_fs_mockado(bloco(`
        $ incremento = @ "biblioteca"
        incremento 6
      `))
      const escopo = await executar_com_fs_mockado(bloco(`
        $ incremento = biblioteca
        42
      `))
      const aninhado = await executar_com_fs_mockado(bloco(`
        $ incremento = @ "submódulos/b.0"
        incremento 4
      `))
      const pai = await executar_com_fs_mockado(bloco(`
        $ incremento = @ "submódulos/b-pai.0"
        incremento 6
      `))
      return [biblioteca, incremento, escopo, aninhado, pai]
    },
    argumento: undefined,
    retorno_esperado: [5, 7, 42, 5, 7],
  },
]
