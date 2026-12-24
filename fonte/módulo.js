import { readFileSync } from "node:fs"
import { dirname, extname, resolve, isAbsolute } from "node:path"
import { código_para_símbolos } from "./código-para-símbolos.js"
import { símbolos_para_árvore } from "./símbolos-para-árvore.js"
import { árvore_para_valor, símbolo_do_carregador } from "./árvore-para-valor.js"
import { formatar_erro } from "./erro.js"

const analisar = (código, arquivo) => {
  const tokens = código_para_símbolos(código)
  const sintaxe = símbolos_para_árvore({ entrada: tokens, posição: 0 })

  if (sintaxe.erro) {
    throw new Error(formatar_erro({ ...sintaxe, entrada: código, tokens, arquivo }))
  }

  return sintaxe.valor
}

const criar_ambiente = arquivo =>
  new Map([
    [símbolo_do_carregador, caminho => {
      const atual = arquivo === undefined ? undefined : resolve(arquivo)
      const relativo = atual === undefined
        ? caminho
        : isAbsolute(caminho) ? caminho : resolve(dirname(atual), caminho)
      const módulo = extname(relativo) === "" ? `${relativo}.0` : relativo
      return executar_arquivo(módulo)
    }],
  ])

export const avaliar = (código, arquivo) => {
  const árvore = analisar(código, arquivo)
  const ambiente = arquivo === undefined ? new Map() : criar_ambiente(arquivo)
  return árvore_para_valor(árvore, ambiente)
}

export const executar_arquivo = arquivo => {
  const caminho = resolve(arquivo)
  return avaliar(readFileSync(caminho, "utf8"), caminho)
}
