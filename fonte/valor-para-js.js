const operadores_booleanos = new Set(["!", ">", ">=", "<", "<=", "==", "!=", "===", "!=="])

const identificador_js = nome => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(nome)

const intrínsecas_js = {
  definir: `k=>v=>o=>{if(typeof k!=="string"||o===null||typeof o!=="object"||Array.isArray(o))throw Error("Argumentos inválidos para definir");return {...o,[k]:v}}`,
  remover: `k=>o=>{if(typeof k!=="string"||o===null||typeof o!=="object"||Array.isArray(o))throw Error("Argumentos inválidos para remover");return Object.fromEntries(Object.entries(o).filter(([chave])=>chave!==k))}`,
  mesclar: `a=>b=>{if(a===null||b===null||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)||Array.isArray(b))throw Error("Argumentos inválidos para mesclar");return {...a,...b}}`,
  buscar: `k=>alternativa=>o=>{if(Array.isArray(o)){if(!Number.isInteger(k)||k<0)throw Error("Índice inválido");return Object.hasOwn(o,k)?o[k]:alternativa}if(o===null||typeof o!=="object"||typeof k!=="string")throw Error("Argumentos inválidos para buscar");return Object.hasOwn(o,k)?o[k]:alternativa}`,
  mapear: `f=>lista=>{if(typeof f!=="function"||!Array.isArray(lista))throw Error("Argumentos inválidos para mapear");return lista.map(x=>f(x))}`,
}

const padrão_para_js = padrão => {
  if (typeof padrão === "string") return padrão
  if (padrão?.objeto !== undefined) {
    const propriedades = Object.entries(padrão.objeto).map(([chave, valor]) => {
      const alias = padrão_para_js(valor)
      if (typeof valor === "string" && valor === chave) {
        return identificador_js(chave)
          ? chave
          : `${JSON.stringify(chave)}:${chave}`
      }
      return `${identificador_js(chave) ? chave : JSON.stringify(chave)}:${alias}`
    })
    if (padrão.resto !== undefined) propriedades.push(`...${padrão.resto}`)
    return `{${propriedades.join(",")}}`
  }
  if (padrão?.lista !== undefined) {
    const elementos = padrão.lista.map(padrão_para_js)
    if (padrão.resto !== undefined) elementos.push(`...${padrão.resto}`)
    return `[${elementos.join(",")}]`
  }
  return "undefined"
}

const converter = (árvore, topo, corpo_de_função = false, condição = false, permitir_chave_ausente = false) => {
  if (Array.isArray(árvore)) return `[${árvore.map(item => converter(item, false)).join(",")}]`
  if (typeof árvore === "string") return JSON.stringify(árvore)
  if (typeof árvore === "number" || typeof árvore === "boolean") return String(árvore)

  if (árvore?.agrupado) {
    const { agrupado, ...expressão } = árvore
    if (corpo_de_função && expressão.bloco) return converter(expressão, false, true)
    return `(${converter(expressão, false, false, false, permitir_chave_ausente)})`
  }

  if (árvore?.número !== undefined) return árvore.número

  if (árvore?.texto !== undefined) return árvore.texto

  if (árvore?.booleano !== undefined) return String(árvore.booleano)

  if (árvore?.intrínseca !== undefined) {
    return `(${intrínsecas_js[árvore.intrínseca]})`
      + árvore.argumentos.map(argumento => `(${converter(argumento, false)})`).join("")
  }

  if (árvore?.lista !== undefined) {
    return `[${árvore.lista.map(item => item.espalhamento !== undefined
      ? `...${converter(item.espalhamento, false)}`
      : converter(item, false)).join(",")}]`
  }

  if (árvore?.função !== undefined) {
    const { parâmetro, corpo } = árvore.função
    const tem_guardas = corpo?.bloco?.some(instrução => instrução.guarda !== undefined)
    const padrão = padrão_para_js(parâmetro)
    return `(${padrão})=>${converter(corpo, false, tem_guardas)}`
  }

  if (árvore?.objeto !== undefined) {
    if (árvore.membros !== undefined) {
      const propriedades = árvore.membros.map(membro => membro.espalhamento !== undefined
        ? `...${converter(membro.espalhamento, false)}`
        : `${membro[0] === "__proto__" ? '["__proto__"]' : JSON.stringify(membro[0])}:${converter(membro[1], false)}`)
      return `({${propriedades.join(",")}})`
    }
    const propriedades = Object.entries(árvore.objeto)
      .map(([chave, valor]) => `${chave === "__proto__" ? '["__proto__"]' : JSON.stringify(chave)}:${converter(valor, false)}`)
      .join(",")
    return `({${propriedades}})`
  }

  if (Array.isArray(árvore?.modelo_texto)) {
    return "`" + árvore.modelo_texto.map(item => {
      if (typeof item === "string") return item.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${")
      return `\${${converter(item, false)}}`
    }).join("") + "`"
  }

  if (árvore?.modelo_texto !== undefined) return `\`${árvore.modelo_texto.slice(1, -1)}\``

  if (árvore?.identificador !== undefined) {
    return árvore.identificador
  }

  if (árvore?.aplicação) {
    const { função, argumento } = árvore.aplicação
    const chave_ausente = permitir_chave_ausente ? "return undefined" : 'throw Error("Chave inexistente em objeto")'
    return `((f,a)=>{if(typeof f==="function")return f(a);`
      + `if(typeof f==="string"||Array.isArray(f)){if(!Number.isInteger(a)||a<0||a>=f.length)throw Error("Índice inválido");return f[a]}`
      + `if(f!==null&&typeof f==="object"){if(typeof a!=="string")throw Error("Chave inválida para objeto");`
      + `if(!Object.hasOwn(f,a)){${chave_ausente}}return f[a]}throw Error("Aplicação de valor não aplicável")})`
      + `(${converter(função, false)},${converter(argumento, false)})`
  }

  if (árvore?.bloco) {
    const última = árvore.bloco.at(-1)
    if (árvore.bloco.length === 0
      || última?.associação !== undefined
      || última?.guarda !== undefined) {
      throw new Error("O bloco não possui uma expressão final")
    }
    if (corpo_de_função && árvore.bloco.some(instrução => instrução.guarda !== undefined)) {
      const alternativa = última?.guarda || última?.associação
        ? "undefined"
        : converter(última, false)
      return árvore.bloco
        .filter(instrução => instrução.guarda !== undefined)
        .reduceRight((alternativa, instrução) => {
          const { condição, corpo } = instrução.guarda
          if (condição === undefined) return converter(corpo, false)
          return `${converter(condição, false, false, true)}?${converter(corpo, false)}:${alternativa}`
        }, alternativa)
    }

    const último = árvore.bloco.length - 1
    const instruções = árvore.bloco.map((instrução, i) => {
      if (instrução.associação) {
        const { identificador, valor } = instrução.associação
        return `const ${identificador}=${converter(valor, false, true)}`
      }
      if (instrução.guarda) {
        const { condição, corpo } = instrução.guarda
        if (condição === undefined) {
          return `return ${converter(corpo, false)}`
        }
        return `if(${converter(condição, false)})return ${converter(corpo, false)}`
      }
      const código = converter(instrução, false)
      return !topo && i === último ? `return ${código}` : código
    }).join(";")
    if (corpo_de_função) {
      return `{${instruções}}`
    }
    return topo ? instruções : `(()=>{${instruções}})()`
  }

  if (árvore?.ternário) {
    const { condição, verdadeiro, falso } = árvore.ternário
    return `${converter(condição, false)}?${converter(verdadeiro, false)}:${converter(falso, false)}`
  }

  if (árvore?.operação) {
    const { operador, esquerda, direita } = árvore.operação
    if (operador === "??") {
      return `((${converter(esquerda, false, false, false, true)})||(${converter(direita, false)}))`
    }
    const contexto_condicional = condição && ["!", "&&", "||"].includes(operador)
    const base = operador === "**"
      ? `(${converter(esquerda, false, false, contexto_condicional)})`
      : converter(esquerda, false, false, contexto_condicional)
    const expressão = esquerda === undefined
      ? `${operador}${converter(direita, false, false, contexto_condicional)}`
      : `${base}${operador}${converter(direita, false, false, contexto_condicional)}`
    if (condição) return expressão
    return operadores_booleanos.has(operador) ? `(${expressão}?1:0)` : expressão
  }
}

export const valor_para_js = árvore => converter(árvore, true)