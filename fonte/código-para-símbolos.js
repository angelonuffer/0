const regra = (expressão, ao_encontrar = () => {}) => ({
  expressão,
  encontrar: ({ entrada, posição }) => {
    const regex = new RegExp(`^(?:${expressão.source})`, expressão.flags.replace(/[gy]/g, ""));
    return regex.exec(entrada.slice(posição));
  },
  ao_encontrar,
});

const regras = {
  ignore: {
    encontrar: ({ entrada, posição }) => {
      if (/^\s/.test(entrada.slice(posição))) {
        return /^\s+/.exec(entrada.slice(posição));
      }
      if (entrada.startsWith("//", posição)) {
        return /^[^\r\n]*/.exec(entrada.slice(posição));
      }
      if (entrada.startsWith("/*", posição)) {
        let profundidade = 1;
        let fim = posição + 2;
        while (fim < entrada.length && profundidade > 0) {
          if (entrada.startsWith("/*", fim)) {
            profundidade++;
            fim += 2;
          } else if (entrada.startsWith("*/", fim)) {
            profundidade--;
            fim += 2;
          } else {
            fim++;
          }
        }
        if (profundidade > 0) {
          return { erro: `Erro léxico na posição ${entrada.length}`, posição: entrada.length };
        }
        const texto = entrada.slice(posição, fim);
        return [texto];
      }
      return null;
    },
  },
  texto: regra(/"([^\"]*)"/g),
  modelo_texto: {
    encontrar: ({ entrada, posição, estado }) => {
      const modelo = estado.pilha_de_modelos.at(-1);
      const expressão = modelo?.aguardando_segmento_do_modelo
        && entrada[posição] === "}"
        && modelo.profundidade_do_interpolação === 0
        ? /^}[^`]*?(?:\$\{|`)/
        : /^`[^`]*?(?:\$\{|`)/;
      return expressão.exec(entrada.slice(posição));
    },
    ao_encontrar: (correspondência, estado) => {
      const texto = correspondência[0];
      let modelo = estado.pilha_de_modelos.at(-1);

      if (texto.startsWith("`")) {
        modelo = {
          aguardando_segmento_do_modelo: texto.endsWith("${"),
          profundidade_do_interpolação: 0,
        };
        estado.pilha_de_modelos.push(modelo);
        if (texto.endsWith("`")) {
          estado.pilha_de_modelos.pop();
        }
      } else if (modelo) {
        if (texto.endsWith("${")) {
          modelo.aguardando_segmento_do_modelo = true;
          modelo.profundidade_do_interpolação = 0;
        } else if (texto.endsWith("`")) {
          modelo.aguardando_segmento_do_modelo = false;
          estado.pilha_de_modelos.pop();
        }
      }
    },
  },
  número: regra(/[0-9]+/g),
  identificador: regra(/[\p{L}_][\p{L}\p{N}_]*/gu),
  operador: regra(/\?\?|\?|=>|>=|<=|===|!==|==|!=|&&|\|\||\|>|\*\*|\||[+*/%><!-]/g),
  pontuação: regra(
    /\.\.\.|[\[\]{}();:#$=@]/g,
    (correspondência, estado) => {
      const modelo = estado.pilha_de_modelos.at(-1);
      if (!modelo) return;
      if (correspondência[0] === "{") modelo.profundidade_do_interpolação++;
      if (correspondência[0] === "}"
        && modelo.profundidade_do_interpolação > 0) {
        modelo.profundidade_do_interpolação--;
      }
    },
  ),
};

export const código_para_símbolos = entrada => {
  const tokens = [];
  let posição = 0;
  let linha = 1;
  const estado = {
    pilha_de_modelos: [],
  };

  while (posição < entrada.length) {
    if (entrada[posição] === '"' && !entrada.slice(posição + 1).includes('"')) {
      return { erro: `Erro léxico na posição ${entrada.length}`, posição: entrada.length };
    }
    if (entrada[posição] === "`"
      && !entrada.slice(posição + 1).includes("`")) {
      return { erro: `Erro léxico na posição ${entrada.length}`, posição: entrada.length };
    }

    let correspondência;
    let regra_encontrada;

    for (const [tipo, regra] of Object.entries(regras)) {
      correspondência = regra.encontrar({ entrada, posição, estado });
      if (correspondência?.erro) return correspondência;
      if (correspondência) {
        regra_encontrada = tipo;
        break;
      }
    }

    if (!correspondência) {
      return { erro: `Erro léxico na posição ${posição}`, posição };
    }

    const fim = posição + correspondência[0].length;
    if (regra_encontrada !== "ignore") {
      tokens.push({
        tipo: regra_encontrada,
        valor: correspondência[0],
        [regra_encontrada]: correspondência[0],
        início: posição,
        fim,
        linha,
      });
    }
    regras[regra_encontrada].ao_encontrar?.(correspondência, estado);
    linha += (correspondência[0].match(/\r\n|[\r\n]/g) ?? []).length;
    posição = fim;
  }

  tokens.push({ tipo: "fim" });
  Object.defineProperty(tokens, "fim_da_entrada", {
    value: entrada.length,
  });

  return tokens;
};
