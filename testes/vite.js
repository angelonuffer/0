import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import mock_fs from "mock-fs"
import vitePlugin0 from "../vite.js"

const diretório = dirname(fileURLToPath(import.meta.url))
const transformar = (código, id = "/projeto/módulo.0") =>
  vitePlugin0().transform(código, id)

const transformar_com_fs_mockado = (código, id) => {
  mock_fs({
    [diretório]: {
      "biblioteca.0": "$ unused = 1 / 0\nx => x + 1",
      "módulo.0": "",
    },
  })
  try {
    return transformar(código, id)
  } finally {
    mock_fs.restore()
  }
}


export default [
  {
    função: código => {
      try { transformar(código) } catch (erro) { return erro.message }
    },
    argumento: "1 2",
    retorno_esperado: 'Módulo /projeto/módulo.0: Aplicação de valor não aplicável: número (1). AST: {"aplicação":{"função":{"número":"1"},"argumento":{"número":"2"}}}',
  },
  {
    função: transformar,
    argumento: "2 + 3",
    retorno_esperado: "export default 5",
  },
  {
    função: transformar,
    argumento: "x => x + 1",
    retorno_esperado: "export default (x)=>x+1",
  },
  {
    função: código => transformar_com_fs_mockado(código, `${diretório}/módulo.0`),
    argumento: "biblioteca",
    retorno_esperado: 'import biblioteca from "./biblioteca.0"\nexport default biblioteca',
  },
  {
    função: código => transformar(código, `${diretório}/módulo.0`),
    argumento: "biblioteca => biblioteca",
    retorno_esperado: "export default (biblioteca)=>biblioteca",
  },
  {
    função: código => transformar(código, "/projeto/módulo.js"),
    argumento: "2 + 3",
    retorno_esperado: null,
  },
  {
    função: código => transformar(código, "/projeto/módulo.0?import"),
    argumento: "2 + 3",
    retorno_esperado: "export default 5",
  },
]
