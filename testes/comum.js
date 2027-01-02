import { código_para_símbolos } from "../fonte/código-para-símbolos.js";
import { símbolos_para_árvore } from "../fonte/símbolos-para-árvore.js";
import { árvore_para_valor } from "../fonte/árvore-para-valor.js";
import { valor_para_js } from "../fonte/valor-para-js.js";
import { formatar_erro } from "../fonte/erro.js";
import { avaliar } from "../fonte/módulo.js";

export const bloco = texto => {
  const linhas = texto.split("\n")
  if (linhas[0].trim() === "") linhas.shift()
  if (linhas.at(-1).trim() === "") linhas.pop()

  const indentação = linhas[0]?.match(/^ */)?.[0].length ?? 0
  return linhas
    .map(linha => linha.replace(new RegExp(`^ {0,${indentação}}`), ""))
    .join("\n")
}

export const teste = opções => {
  const chaves_permitidas = ["entrada", "símbolos", "árvore", "valor", "js", "erro", "erro_execução", "arquivo"]
  const chaves = opções && typeof opções === "object" ? Object.keys(opções) : []
  const ausentes = ["entrada"].filter(chave => !chaves.includes(chave))
  const extras = chaves.filter(chave => !chaves_permitidas.includes(chave))

  if (!opções || typeof opções !== "object" || ausentes.length > 0 || extras.length > 0) {
    const detalhes = [
      ...(ausentes.length > 0 ? [`obrigatórias ausentes: ${ausentes.join(", ")}`] : []),
      ...(extras.length > 0 ? [`chaves não permitidas: ${extras.join(", ")}`] : []),
    ].join("; ")
    return [{
      função: () => { throw new Error(`Definição de teste inválida (${detalhes || "esperado um objeto"})`) },
      argumento: opções,
      retorno_esperado: undefined,
    }]
  }

  const {
    entrada,
    símbolos,
    árvore = undefined,
    valor = undefined,
    js = undefined,
    erro = undefined,
    erro_execução = undefined,
    arquivo,
  } = opções
  return [
    ...(símbolos !== undefined ? [{
      função: entrada => {
        const resultado = código_para_símbolos({ entrada, posição: 0 })
        return resultado.erro ? resultado : resultado.valor
      },
      argumento: entrada,
      retorno_esperado: [...símbolos, { tipo: "fim" }],
    }] : []),
    ...(árvore !== undefined ? [{
      função: entrada => {
        const resultado = código_para_símbolos({ entrada, posição: 0 })
        if (resultado.erro) return resultado
        const sintaxe = símbolos_para_árvore({ entrada: resultado.valor, posição: 0 })
        return sintaxe.erro ? sintaxe : sintaxe.valor
      },
      argumento: entrada,
      retorno_esperado: árvore,
    }] : []),
    ...(erro !== undefined ? [{
      função: entrada => {
        const resultado = código_para_símbolos({ entrada, posição: 0 })
        if (resultado.erro) return formatar_erro({ ...resultado, entrada, tokens: resultado })
        const tokens = resultado.valor
        const sintaxe = símbolos_para_árvore({ entrada: tokens, posição: 0 })
        if (!sintaxe.erro) return undefined
        return formatar_erro({ ...sintaxe, entrada, tokens })
      },
      argumento: entrada,
      retorno_esperado: erro,
    }] : []),
    ...(erro_execução !== undefined ? [{
      função: entrada => {
        try {
          const resultado = código_para_símbolos({ entrada, posição: 0 })
          if (resultado.erro) return formatar_erro({ ...resultado, entrada, tokens: resultado })
          const sintaxe = símbolos_para_árvore({ entrada: resultado.valor, posição: 0 })
          if (sintaxe.erro) return formatar_erro({ ...sintaxe, entrada, tokens: resultado.valor })
          return árvore_para_valor(sintaxe.valor)
        } catch (erro) {
          return erro.message
        }
      },
      argumento: entrada,
      retorno_esperado: erro_execução,
    }] : []),
    ...(valor !== undefined ? [{
      função: entrada => {
        if (arquivo !== undefined) return avaliar(entrada, arquivo)
        const resultado = código_para_símbolos({ entrada, posição: 0 })
        if (resultado.erro) return resultado
        const sintaxe = símbolos_para_árvore({ entrada: resultado.valor, posição: 0 })
        return árvore_para_valor(sintaxe.valor)
      },
      argumento: entrada,
      retorno_esperado: valor,
    }] : []),
    ...(js !== undefined ? [{
      função: entrada => {
        const resultado = código_para_símbolos({ entrada, posição: 0 })
        if (resultado.erro) return resultado
        const sintaxe = símbolos_para_árvore({ entrada: resultado.valor, posição: 0 })
        return valor_para_js(árvore_para_valor(sintaxe.valor)) ?? ""
      },
      argumento: entrada,
      retorno_esperado: js,
    }] : [])
  ]
}
