# Linguagem 0

A **0** é uma linguagem funcional com sintaxe inspirada na notação matemática, sem palavras reservadas em linguagem natural; essa simplicidade sintática reduz ambiguidades, facilita a aprendizagem e favorece composição e raciocínio formal.

## Executar um módulo

Para executar um arquivo `.0`:

```bash
npx angelonuffer/0 <módulo.0>
```

Também é possível executar um módulo por URL HTTPS:

```bash
npx angelonuffer/0 https://exemplo.com/pasta/módulo.0
```

As importações dentro de módulos HTTPS são resolvidas pela URL do módulo.
Assim, `@ "../biblioteca.0"` usa o diretório superior da URL atual.

Avalia a expressão final do módulo e imprime o resultado.
Quando o resultado é uma função, a CLI o executa como uma máquina de estados.
A primeira mensagem contém `[{ }, 0, argv, envp]`; retornos devem ser listas
com o objeto de estados como primeiro item e o número da chamada como segundo.

Os comandos suportados são ler entrada padrão (`0`), escrever (`1`) e sair (`60`),
usando seus números como referências. Ler usa `[estado, 0, descritor]`, com o
descritor `0`; o texto recebido volta na próxima mensagem como
`[estado, 0, texto]`. Escrever usa `[estado, 1, descritor, texto]`, com o
descritor `1` para saída padrão ou `2` para saída de erro padrão. Sair usa
`[estado, 60, código]`, com código inteiro de `0` a `255`.
O estado retornado pela função é usado na próxima chamada da máquina.

Arquivos `.0` na mesma pasta ficam disponíveis como identificadores com o nome
do arquivo sem a extensão. Eles só são lidos e avaliados quando o identificador
é utilizado.

## Gerar executável Linux x86_64

O gerador ainda é experimental e pode ser usado diretamente a partir do
repositório:

```js
import { writeFileSync } from "node:fs"
import { avaliar } from "./fonte/módulo.js"
import { valor_para_linux_x86_64 } from "./fonte/valor-para-linux-x86_64.js"

const valor = avaliar('"olá"')
writeFileSync("programa", valor_para_linux_x86_64(valor), { mode: 0o755 })
```

Por enquanto, valores concretos são impressos como pela CLI. Funções só são
suportadas na forma `mensagem => [mensagem 0 ; 60 ; código]`, com código
constante de 0 a 255. Outras funções e valores simbólicos geram erro: ainda não
há compilação geral da máquina de estados, nem opção de geração na CLI.

Veja `exemplos/` para fontes e binários Linux x86_64 de demonstração.

## Usar com Vite

Instale o plugin a partir do GitHub, fixando a dependência em um commit:

```bash
npm install --save-dev github:angelonuffer/0#COMMIT_SHA
```

Substitua `COMMIT_SHA` pelo SHA completo do commit desejado.

Adicione-o à configuração do Vite:

```js
import { defineConfig } from "vite"
import plugin0 from "0"

export default defineConfig({
  plugins: [plugin0()],
})
```

Depois, importe arquivos `.0` como módulos. O valor da expressão final do
módulo fica disponível como `default`. Referências a módulos `.0` da mesma
pasta são resolvidas pelo nome do arquivo, como no interpretador:

```js
import incrementar from "./incrementar.0"
```

Para incluir todos os arquivos `.0` de uma pasta no bundle, use a descoberta
de módulos do Vite:

```js
const módulos = import.meta.glob("./**/*.0", {
  eager: true,
  import: "default",
})
```

O plugin transforma os arquivos `.0` encontrados pelo Vite; ele não inclui
arquivos que não sejam importados nem encontrados por `import.meta.glob`.

## Executar os testes

```bash
npm ci
node testar.js
```

## ABI de valores nativos Linux x86-64

Cada valor ocupa um registro de 24 bytes, alinhado a 8 bytes, com três
palavras de 64 bits little-endian: tag, dados e extra. Referências são
deslocamentos em bytes a partir do início da arena, não ponteiros absolutos;
o deslocamento zero é válido. As tags são exportadas em `TIPOS_VALOR_NATIVOS`:

| Tag | Valor | Dados | Extra |
| --- | --- | --- | --- |
| 0 | ausente | zero | zero |
| 1 | null | zero | zero |
| 2 | booleano | 0 ou 1 | zero |
| 3 | número | bits IEEE-754 binary64 | zero |
| 4 | texto | referência aos bytes UTF-8 | quantidade de bytes |
| 5 | lista | referência à tabela | quantidade de elementos |
| 6 | objeto | referência à tabela | quantidade de propriedades |
| 7 | função | referência ao código executável | referência ao ambiente ou `0xffffffffffffffff` se ausente |

Cada entrada de lista é uma referência de 64 bits a um registro; cada entrada
de objeto é um par de referências a registros de texto (chave) e valor. Textos
não possuem terminador. Objetos, listas e funções compartilhados mantêm a mesma
referência, inclusive entre operandos de uma operação. Referências e tabelas
permanecem válidas enquanto a arena existir. `representar_valor_nativo` constrói a arena e
`ler_valor_nativo` lê um registro sem converter os tipos; `MemóriaNativa.ler`
acessa apenas a região já alocada, assim como `MemóriaNativa.escrever`. Valores
cíclicos, simbólicos, tipos JavaScript não
suportados e textos com substitutos UTF-16 isolados são rejeitados.

No executável, a arena é estática e somente leitura, `rbx` aponta para ela e a
entrada consulta o registro raiz. Resultados temporários das operações ocupam
a pilha; não há alocador dinâmico no executável.
Para funções, salta para o código indicado com o campo de ambiente em `rdx`.
Só são geradas funções de saída ou escrita constantes, sem ambiente; outras
funções falham explicitamente. Para outros valores, a formatação ainda é feita
na geração, e a escrita nativa lê um registro de texto na mesma ABI. Não há
avaliador ou formatador geral de valores em tempo de execução.

`operação_para_linux_x86_64(operador, esquerda, direita)` gera um ELF que
executa uma operação sobre registros da arena. O resultado é escrito em stdout
como um registro binário de 24 bytes nessa ABI; referências no resultado
continuam relativas à arena embutida no ELF. Em caso de tipos não suportados,
o programa escreve um erro em stderr e termina com status 1. Operadores não
suportados e valores não representáveis são rejeitados na geração.

São suportados `!`, `&&`, `||` e `??` (este último usa falsidade, não apenas
ausência), `+`, `-`, `*`, `/`, `%`, comparações numéricas e igualdade.
Comparações retornam o número 0 ou 1. A aritmética exige dois números;
comparações ordenadas exigem dois números; igualdade estrita distingue tags,
compara textos pelo conteúdo e coleções por identidade. A igualdade não estrita
também aceita `null` e ausente entre si, mas outras combinações de tags
diferentes são rejeitadas, sem coerção. Outros operadores, incluindo `**`,
ainda não são suportados. Os dois operandos já devem ser valores concretos:
esta interface não avalia expressões nem implementa curto-circuito de efeitos.
Resultados não finitos são números IEEE-754 no runtime; o avaliador mantém
operações que produzem esses resultados como expressões simbólicas.

## Usar como Dev Container Feature

Adicione a feature a `.devcontainer/devcontainer.json`:

```json
{
	"features": {
		"ghcr.io/angelonuffer/0/0:0.0.0": {}
	}
}
```

A opção `ref` aceita o nome de um branch, uma tag ou um SHA de commit. Também aceita `semver:<intervalo>`, como `semver:^0.2.0`, para selecionar uma tag compatível existente no repositório. Sem a opção, a feature instala o conteúdo atual da branch `main`. Por exemplo, para fixar uma referência:

```json
{
	"features": {
		"ghcr.io/angelonuffer/0/0:0.0.0": {
			"ref": "<branch-tag-SHA-ou-semver>"
		}
	}
}
```

Depois de alterar a configuração, reconstrua o Dev Container.