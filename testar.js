import { testar } from "./testes/uniteste.js"
import aritmética from "./testes/aritmética.js"
import comparação from "./testes/comparação.js"
import lógica from "./testes/lógica.js"
import nome from "./testes/nome.js"
import texto from "./testes/texto.js"
import lista from "./testes/lista.js"
import região from "./testes/região.js"
import objeto from "./testes/objeto.js"
import coleções from "./testes/coleções.js"
import função from "./testes/função.js"
import importação from "./testes/importação.js"
import vite from "./testes/vite.js"
import léxico from "./testes/léxico.js"
import simplificação from "./testes/simplificação.js"
import cli from "./testes/cli.js"
import dialeto from "./testes/dialeto.js"
import ternário from "./testes/ternário.js"
import símbolos_para_árvore from "./testes/símbolos-para-árvore.js"
import valor_para_linux_x86_64 from "./testes/valor-para-linux-x86_64.js"
import exemplos from "./testes/exemplos.js"

const resultado = await testar([
  ...dialeto,
  ...símbolos_para_árvore,
  ...valor_para_linux_x86_64,
  ...exemplos,
  ...aritmética,
  ...comparação,
  ...lógica,
  ...nome,
  ...texto,
  ...lista,
  ...região,
  ...objeto,
  ...coleções,
  ...função,
  ...importação,
  ...vite,
  ...léxico,
  ...simplificação,
  ...cli,
  ...ternário,
])

process.stdout.write(resultado.saída + "\n")
process.exit(resultado.código)
