import { fileURLToPath } from "node:url"
import { bloco, teste } from "./comum.js"
import { executar_arquivo } from "../fonte/módulo.js"

const arquivo = fileURLToPath(import.meta.url)

export default [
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
  ...teste({
    entrada: bloco(`
      $ biblioteca = @"biblioteca"
      biblioteca 4
    `),
    valor: 5,
    arquivo,
  }),
  ...teste({
    entrada: bloco(`
      $ incremento = @ "biblioteca"
      incremento 6
    `),
    valor: 7,
    arquivo,
  }),
  ...teste({
    entrada: bloco(`
      $ incremento = biblioteca
      42
    `),
    valor: 42,
    arquivo,
  }),
  ...teste({
    entrada: bloco(`
      $ incremento = @ "submódulos/b.0"
      incremento 4
    `),
    valor: 5,
    arquivo,
  }),
  ...teste({
    entrada: bloco(`
      $ incremento = @ "submódulos/b-pai.0"
      incremento 6
    `),
    valor: 7,
    arquivo,
  }),
]
