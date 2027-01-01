# Gramática da linguagem 0

Este documento descreve a sintaxe e o comportamento da linguagem 0.

## 1. Tokens léxicos

A análise léxica reconhece os seguintes tipos:

| Tipo | Exemplos |
| --- | --- |
| `número` | `0`, `42`, `2147483647` |
| `texto` | `"abc"` |
| `modelo_texto` | `` `abc` ``, `` `Olá ${nome}` `` |
| `identificador` | `x`, `lista_1`, `_interno` |
| `operador` | `=>`, `>=`, `<=`, `==`, `!=`, `===`, `!==`, `&&`, `\|\|`, `??`, `\|`, `\|>`, `+`, `*`, `/`, `%`, `**`, `>`, `<`, `!`, `-`, `?` |
| `pontuação` | `...`, `[`, `]`, `{`, `}`, `(`, `)`, `;`, `:`, `#`, `$`, `=`, `@`, `\|` |

Os símbolos são reconhecidos antes de identificadores e números conforme a ordem das regras léxicas. Espaços em branco e comentários não geram tokens.

## 2. Programa e blocos

Um programa é uma expressão ou uma sequência de elementos separados por linhas ou por espaços.

```0
42
```

```0
$ x = 10
$ y = 20
x + y
```

Os elementos de um bloco são avaliados em sequência. O valor do bloco é o resultado do último elemento, exceto quando o último elemento é uma associação.

Cada associação cria um nome no bloco atual:

```0
$ nome = expressão
```

Nomes válidos começam com uma letra ou `_` e podem continuar com letras, dígitos ou `_`:

```text
incrementar
lista_1
_interno
```

O conteúdo dos módulos `.0` é tratado como o bloco do arquivo.

## 3. Espaços, comentários e linhas

Espaços, tabulações e quebras de linha são ignorados fora das cadeias de caracteres e dos modelos de texto.

Comentários começam com `//` e continuam até o fim da linha:

```0
// isto é ignorado
1 + 2 // isto também é ignorado
```

Comentários em bloco começam com `/*` e terminam com `*/`. Eles podem
abranger várias linhas e podem ser aninhados:

```0
/* isto é ignorado
   /* inclusive este comentário interno */
*/
1 + 2
```

A quebra de linha participa da aplicação de funções: argumentos são aplicados em uma função somente na mesma linha em que essa função aparece.

## 4. Tipos de átomo

### 4.1 Números

Os números são sequências de um ou mais dígitos:

```0
0
42
2147483647
```

No valor da linguagem são convertidos para números JavaScript. Entradas numéricas muito grandes podem deixar de ser representadas exatamente.

### 4.2 Textos

Textos usam aspas duplas:

```0
"Olá"
""
"a string pode conter espaços"
```

Aspas dentro do texto não possuem uma regra de escape especial no léxico atual.

### 4.3 Modelos de texto

Modelos de texto usam crases:

```0
`Olá`
```

Valores podem ser interpolados com `${...}`:

```0
$ nome = "Alice"
$ sobrenome = "Silva"
`Nome: ${nome} ${sobrenome}`
```

Em um modelo interpolado, os valores são convertidos em texto antes da concatenação.

### 4.4 Listas

Uma lista usa `[` e `]` e separa seus elementos com `;`:

```0
[]
[ 2 ; 3 ; 5 ]
```

O `;` final é opcional:

```0
[ 1 ; 2 ; ]
```

Um elemento pode ser propagado com `...`:

```0
$ base = [ 10 ; 20 ]
$ completa = [ ...base ; 30 ]
```

### 4.5 Objetos

Um objeto usa `{` e `}` e separa membros com `;`:

```0
{ nome: "Alice" ; idade: 42 }
{ "nome": "Alice" ; "idade": 42 }
```

As chaves podem ser identificadores ou textos:

```0
{ ativo: 1 }
{ "nome completo": "Alice Silva" }
```

O `;` final é opcional.

Um objeto pode receber membros de outro objeto com propagação:

```0
$ pessoa = { "nome": "Alice" }
{ ...pessoa ; "ativo": 1 }
```

Membros posteriores substituem membros anteriores.

Um membro `-"chave"` remove essa chave do objeto que está sendo construído:

```0
{ ...pessoa ; -"idade" }
```

A chave deve ser um texto literal. A remoção não altera os objetos propagados
e não causa erro se a chave estiver ausente. Os membros são processados na
ordem: uma propriedade ou propagação posterior pode adicionar a chave novamente.

### 4.6 Operações de coleções

`@-` cria um novo objeto sem a propriedade indicada, sem alterar o objeto
original:

```0
@- chave objeto
```

As chaves devem ser textos. Uma chave ausente em `@-` não causa erro. Para
adicionar ou substituir uma propriedade, use a propagação em um literal de
objeto:

```0
{ ...objeto ; prop: valor }
```

Para mesclar objetos, use a propagação em um literal de objeto; membros
posteriores prevalecem:

```0
{ ...objeto_1 ; ...objeto_2 }
```

A busca de uma chave ausente pode usar `??`, que já trata o acesso ao objeto
como `undefined` nesse contexto:

```0
objeto "chave" ?? alternativa
```

`@% função lista` aplica a função a cada elemento e retorna uma nova lista,
na ordem original. As operações permanecem simbólicas quando seus operandos
necessários não são conhecidos. Por exemplo:

```0
$ original = { nome: "Alice" }
$ atualizado = { ...original ; nome: "Bia" }
$ nomes = [ original "nome" ; atualizado "nome" ]
nomes |> @% (nome => nome + "!")
```

### 4.7 Agrupamento

Parênteses alteram a associação das expressões:

```0
(2 + 3) * 4
```

## 5. Aplicação

A função e seus argumentos são escritos como expressões separadas por espaço, na mesma linha:

```0
função argumento
```

Várias aplicações são associadas à esquerda:

```0
f 1 2
```

é equivalente a:

```0
(f 1) 2
```

Aplicação funciona também sobre listas e textos: um índice numérico seleciona o elemento:

```0
$ lista = [ 10 ; 20 ; 30 ]
lista 1
```

```0
$ texto = "abcdef"
texto 2
```

O mesmo argumento pode ser uma fatia no formato `início:fim`.
Os limites são opcionais e o fim não é incluído:

```0
$ lista = [ 10 ; 20 ; 30 ; 40 ]
lista 1:
lista :3
lista 1:3
```

Os limites podem ser expressões unárias, inclusive identificadores associados a números:

```0
$ lista = [ 10 ; 20 ; 30 ; 40 ]
$ início = 1
$ fim = 3
lista início:fim
lista início:
lista :fim
```

Objetos podem ser indexados por uma chave textual:

```0
$ pessoa = { "nome": "Alice" }
pessoa "nome"
```

Objetos e listas podem combinar aplicação e métodos:

```0
$ operações = { "incrementar": x => x + 1 }
operações "incrementar" 4
```

## 6. Pipeline

O operador `|>` aplica o valor à esquerda como último argumento da expressão à direita:

```0
$ dobrar = x => x * 2
3 |> dobrar
```

O exemplo acima resulta em `dobrar 3`, que vale `6`.

Quando a expressão à direita já possui argumentos, eles são aplicados antes do valor do pipeline:

```0
$ somar = x => y => x + y
3 |> somar 2
```

Neste exemplo, `somar 2 3` vale `5`.

## 7. Funções

Uma função possui um único parâmetro, seguido por `=>`:

```0
x => x + 1
```

O parâmetro pode desestruturar um objeto. Os nomes indicados ficam
disponíveis no corpo da função:

```0
{ nome ; idade } => nome
```

As propriedades indicadas devem estar presentes no objeto; uma propriedade
ausente causa um erro de execução, inclusive em padrões aninhados.

É possível renomear uma propriedade ou desestruturar objetos aninhados:

```0
{ nome: apelido ; perfil: { ativo } } => apelido
```

Uma propriedade `...nome` no final captura as propriedades restantes:

```0
{ nome ; ...resto } => resto
```

O parâmetro também pode desestruturar uma lista pela posição:

```0
[ primeiro ; segundo ] => segundo
```

Um elemento `...nome` no final captura os elementos restantes da lista:

```0
[ primeiro ; ...restantes ] => restantes
```

O corpo pode ser uma expressão simples:

```0
x => x * 2
```

Funções podem ser aninhadas:

```0
x => y => x + y
```

Aplicação direta:

```0
(x => x + 1) 4
```

No corpo de uma função multilinear, podem existir associações e guardas:

```0
x =>
  $ y = x + 1
  | y > 0 => y
  0
```

Cada guarda condicional começa por `|`, seguida de uma condição, `=>` e o corpo:

```0
| condição => resultado
```

Na avaliação, as guardas são testadas em ordem. A primeira condição verdadeira seleciona seu corpo.
Se nenhuma condição for verdadeira, o último elemento do corpo da função é usado como alternativa:

```0
x =>
  | x > 0 => x
  0
```

Uma associação em um corpo pode ser usada pelas expressões seguintes e não aparece como resultado.

## 8. Operadores

### 8.1 Operadores unários

| Operador | Uso | Significado |
|---|---|---|
| `!` | `! expressão` | negação lógica |
| `#` | `# expressão` | quantidade de elementos de texto ou lista |

Exemplos:

```0
! 0
! 1
#"texto"
#lista
```

### 8.2 Operadores binários

A linguagem usa os seguintes operadores:

| Operador | Significado |
| --- | --- |
| `**` | potência |
| `*` | multiplicação |
| `/` | divisão |
| `%` | resto da divisão |
| `+` | adição ou concatenação de texto |
| `-` | subtração |
| `>` | maior que |
| `>=` | maior ou igual a |
| `<` | menor que |
| `<=` | menor ou igual a |
| `==` | igualdade |
| `!=` | desigualdade |
| `===` | igualdade estrita |
| `!==` | desigualdade estrita |
| `&&` | conjunção |
| `\|\|` | disjunção |
| `??` | valor alternativo para operando falso |
| `? :` | seleção ternária |

Os operadores binários são associados da esquerda para a direita.
O operador ternário `? :` é associado da direita para a esquerda.

### 8.3 Precedência

Da maior para a menor precedência:

1. Átomos, agrupamento, aplicação e operadores unários
2. `**`
3. `*`, `/`, `%`
4. `+`, `-`
5. `>`, `>=`, `<`, `<=`
6. `==`, `!=`, `===`, `!==`
7. `&&`
8. `||`
9. `??`
10. `|>`
11. `? :`
12. Funções

Exemplo:

```0
2 + 3 * 4
```

calcula `14`, pois `*` tem precedência maior que `+`.

As comparações e igualdades usam os operadores correspondentes de JavaScript. Os valores booleanos podem aparecer internamente como números `1` e `0` na linguagem 0.
Para operandos constantes de texto, número ou booleano, `+` também segue JavaScript: se um dos operandos for texto, converte o outro em texto e concatena os dois.

A conjunção e a disjunção têm comportamento curto-circuitado:

- `0 && expressão` produz `0` sem avaliar `expressão`.
- `1 || expressão` produz `1` sem avaliar `expressão`.
- Quando necessário, `&&` produz o valor da direita.
- Quando necessário, `||` produz o valor da esquerda.

O operador `??` produz o valor à esquerda quando ele é verdadeiro; caso
contrário, avalia e produz o valor à direita. Valores falsos incluem `0`,
texto vazio, `null` e `undefined`. Listas e objetos vazios são verdadeiros.
Uma chave ausente em um acesso a objeto diretamente à esquerda de `??` é
tratada como `undefined`; outros acessos a chaves ausentes continuam gerando
erro. Por exemplo:

```0
$ opções = {}
opções "minimo" ?? 1
```

Operações não finitas não são resolvidas para números JavaScript especiais; permanecem como operações ou blocos sintáticos, conforme o contexto.

O operador ternário usa a forma `condição ? resultado_verdadeiro : resultado_falso`.
Ele é associado à direita: `a ? b : c ? d : e` equivale a
`a ? b : (c ? d : e)`. Apenas o ramo selecionado é avaliado.

Exemplos:

```0
1 ? "verdadeiro" : "falso"
0 ? "verdadeiro" : "falso"
1 ? 0 ? "aninhado" : "meio" : "final"
```

## 9. Valores especiais

### Verdade e falsidade

Não existe um literal booleano dedicado na gramática principal. Números diferentes de zero são verdadeiros e zero é falso.

Comparações, negações e resultados booleanos são representados por `1` ou `0`.

## 10. Módulos e carregamento

Um módulo é carregado pelo operador `@` seguido de um texto. O texto identifica o arquivo relativo ao módulo atual:

```0
@ "biblioteca"
```

Pode haver espaço entre `@` e o texto:

```0
$ biblioteca = @ "biblioteca"
$ incremento = biblioteca
incremento 6
```

Arquivos importados devem usar a extensão `.0`. Uma expressão sem extensão é resolvida acrescentando `.0`.

Não existe declaração de exportação. Um módulo exporta sempre o valor produzido pela última expressão do arquivo.
