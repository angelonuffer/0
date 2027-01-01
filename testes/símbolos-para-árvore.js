import { símbolos_para_árvore } from "../fonte/símbolos-para-árvore.js"

const entrada = Object.freeze([
  Object.freeze({
    tipo: "número",
    valor: "1",
    número: "1",
    início: 0,
    fim: 1,
  }),
  Object.freeze({ tipo: "fim" }),
])

export default [{
  função: símbolos_para_árvore,
  argumento: Object.freeze({ entrada, posição: 0 }),
  retorno_esperado: { valor: { número: "1" }, posição: 1 },
}]
