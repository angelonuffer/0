import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, extname, resolve, isAbsolute } from "node:path"
import { fileURLToPath } from "node:url"
import { código_para_símbolos } from "./código-para-símbolos.js"
import { símbolos_para_árvore } from "./símbolos-para-árvore.js"
import { árvore_para_valor, ErroDeExecução, símbolo_do_carregador } from "./árvore-para-valor.js"
import { formatar_erro } from "./erro.js"

const extensões_de_módulo_em_cache = new Map()
const diretório_do_intérprete = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const arquivo_de_cache = resolve(diretório_do_intérprete, "0_cache.json")

const carregar_cache_persistente = () => {
  if (!existsSync(arquivo_de_cache)) return
  try {
    const cache = JSON.parse(readFileSync(arquivo_de_cache, "utf8"))
    if (cache === null || typeof cache !== "object" || Array.isArray(cache)) return
    for (const [url, texto] of Object.entries(cache)) {
      if (typeof texto === "string") extensões_de_módulo_em_cache.set(url, texto)
    }
  } catch {
    // Um cache inválido não impede o interpretador de carregar o módulo.
  }
}

const salvar_cache_persistente = () => {
  try {
    const cache = Object.fromEntries(
      [...extensões_de_módulo_em_cache]
        .filter(([, texto]) => typeof texto === "string"),
    )
    writeFileSync(arquivo_de_cache, JSON.stringify(cache, null, 2), "utf8")
  } catch {
    // O cache é opcional; falhas de escrita não impedem a execução.
  }
}

carregar_cache_persistente()

const é_url = caminho =>
  typeof caminho === "string" && /^https?:\/\//i.test(caminho)

const resolver_módulo = (caminho, atual) => {
  if (é_url(caminho)) {
    const url = new URL(caminho)
    if (extname(url.pathname) === "") url.pathname += ".0"
    return url.href
  }
  if (atual !== undefined && é_url(atual)) {
    const url = new URL(caminho, atual)
    if (extname(url.pathname) === "") url.pathname += ".0"
    return url.href
  }
  const relativo = atual === undefined
    ? caminho
    : isAbsolute(caminho) ? caminho : resolve(dirname(atual), caminho)
  return extname(relativo) === "" ? `${relativo}.0` : relativo
}

const visitar_módulos = (árvore, visitar) => {
  if (Array.isArray(árvore)) {
    árvore.forEach(item => visitar_módulos(item, visitar))
    return
  }
  if (árvore === null || typeof árvore !== "object") return
  if (árvore.módulo !== undefined) visitar(árvore.módulo.slice(1, -1))
  Object.values(árvore).forEach(valor => visitar_módulos(valor, visitar))
}

const carregar_texto_url = async url => {
  carregar_cache_persistente()
  if (extensões_de_módulo_em_cache.has(url)) {
    const texto_em_cache = extensões_de_módulo_em_cache.get(url)
    if (typeof texto_em_cache === "string") return texto_em_cache
  }
  extensões_de_módulo_em_cache.set(url, null)
  let texto
  try {
    const resposta = await fetch(url)
    if (!resposta.ok) throw new Error(`Não foi possível carregar módulo ${url}: ${resposta.status} ${resposta.statusText}`)
    texto = await resposta.text()
  } catch (erro) {
    carregar_cache_persistente()
    if (typeof extensões_de_módulo_em_cache.get(url) === "string") {
      return extensões_de_módulo_em_cache.get(url)
    }
    throw erro
  }
  extensões_de_módulo_em_cache.set(url, texto)
  salvar_cache_persistente()
  return texto
}

const pré_carregar_url = async (url, conjunto = new Set()) => {
  if (conjunto.has(url)) return
  conjunto.add(url)
  const texto = await carregar_texto_url(url)
  const árvore = analisar(texto, url)
  const módulos = []
  visitar_módulos(árvore, caminho => módulos.push(caminho))
  for (const caminho of módulos) {
    const módulo = resolver_módulo(caminho, url)
    if (é_url(módulo)) await pré_carregar_url(módulo, conjunto)
  }
}

const pré_carregar_origem = async (arquivo, conjunto = new Set()) => {
  if (conjunto.has(arquivo)) return
  conjunto.add(arquivo)
  let texto
  if (é_url(arquivo)) {
    texto = await carregar_texto_url(arquivo)
  } else {
    const caminho = resolve(arquivo)
    texto = readFileSync(caminho, "utf8")
  }
  const árvore = analisar(texto, arquivo)
  const módulos = []
  visitar_módulos(árvore, caminho => módulos.push(caminho))
  for (const caminho of módulos) {
    const módulo = resolver_módulo(caminho, arquivo)
    if (é_url(módulo)) await pré_carregar_url(módulo, conjunto)
    else await pré_carregar_origem(módulo, conjunto)
  }
}

const valores_de_módulos_em_cache = new Map()

const verificar_ciclo = (módulo, pilha) => {
  const início = pilha.indexOf(módulo)
  if (início !== -1) {
    throw new Error(`Dependência circular de módulos: ${[...pilha.slice(início), módulo].join(" -> ")}`)
  }
}

const executar_url = (url, pilha) => {
  verificar_ciclo(url, pilha)
  if (valores_de_módulos_em_cache.has(url)) return valores_de_módulos_em_cache.get(url)
  const texto = extensões_de_módulo_em_cache.get(url)
  if (texto === null || texto === undefined) {
    throw new Error(`Módulo URL não pré-carregado: ${url}`)
  }
  const valor = avaliar_com_contexto(texto, url, pilha)
  valores_de_módulos_em_cache.set(url, valor)
  return valor
}

const analisar = (código, arquivo) => {
  const resultado = código_para_símbolos({ entrada: código, posição: 0 })
  if (resultado.erro) {
    throw new Error(resultado.erro)
  }
  const tokens = resultado.valor
  const sintaxe = símbolos_para_árvore({ entrada: tokens, posição: 0 })

  if (sintaxe.erro) {
    throw new Error(formatar_erro({ ...sintaxe, entrada: código, tokens, arquivo }))
  }

  return sintaxe.valor
}

const criar_ambiente = (arquivo, pilha) =>
  new Map([
    [símbolo_do_carregador, caminho => {
      if (arquivo !== undefined && é_url(arquivo)) {
        return executar_url(resolver_módulo(caminho, arquivo), pilha)
      }
      const módulo = resolver_módulo(caminho, arquivo)
      return é_url(módulo) ? executar_url(módulo, pilha) : executar_arquivo_com_contexto(módulo, pilha)
    }],
  ])

const avaliar_com_contexto = (código, arquivo, pilha) => {
  const módulo = arquivo === undefined ? undefined : é_url(arquivo) ? new URL(arquivo).href : resolve(arquivo)
  if (módulo !== undefined) {
    verificar_ciclo(módulo, pilha)
    pilha.push(módulo)
  }
  try {
    const árvore = analisar(código, arquivo)
    const ambiente = arquivo === undefined ? new Map() : criar_ambiente(arquivo, pilha)
    return árvore_para_valor(árvore, ambiente)
  } catch (erro) {
    if (arquivo !== undefined && erro instanceof ErroDeExecução) {
      throw new ErroDeExecução(`Módulo ${arquivo}: ${erro.message}`, { cause: erro })
    }
    throw erro
  } finally {
    if (módulo !== undefined) pilha.pop()
  }
}

export const avaliar = (código, arquivo) => avaliar_com_contexto(código, arquivo, [])

const executar_arquivo_com_contexto = (arquivo, pilha) => {
  const caminho = resolve(arquivo)
  return avaliar_com_contexto(readFileSync(caminho, "utf8"), caminho, pilha)
}

export const executar_arquivo_síncrono = arquivo => executar_arquivo_com_contexto(arquivo, [])

export const executar_arquivo = async arquivo => {
  if (é_url(arquivo)) {
    await pré_carregar_url(resolver_módulo(arquivo, undefined))
    return executar_url(resolver_módulo(arquivo, undefined), [])
  }
  const caminho = resolve(arquivo)
  await pré_carregar_origem(caminho)
  return executar_arquivo_síncrono(caminho)
}
