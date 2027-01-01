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