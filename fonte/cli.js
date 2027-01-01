#! /usr/bin/env node

import { readFileSync, realpathSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { executar_arquivo } from "./módulo.js"
import { aplicar_função } from "./árvore-para-valor.js"

const estado_inicial = { objeto: {} }

const executar_máquina = função => {
	let mensagem = [estado_inicial, 0, process.argv, { objeto: { ...process.env } }]

	while (true) {
		const retorno = aplicar_função(função, mensagem)
		if (!Array.isArray(retorno) || retorno.length < 2) {
			throw new Error("Uma mensagem deve ser uma lista com estado e número")
		}

		const estado = retorno[0]
		const chamada = retorno[1]
		mensagem = [estado, chamada, ...retorno.slice(2)]

		if (chamada === 60) {
			const código = mensagem[2]
			if (!Number.isInteger(código) || código < 0 || código > 255) {
				throw new Error("A chamada de encerramento exige um código inteiro entre 0 e 255")
			}
			process.exitCode = código
			return
		}

		if (chamada === 1) {
			const descritor = mensagem[2]
			if (descritor !== 1 && descritor !== 2) {
				throw new Error("A chamada de escrita exige o descritor 1 (saída padrão) ou 2 (saída de erro padrão)")
			}

			const texto = mensagem[3]
			if (typeof texto !== "string") {
				throw new Error("A chamada de escrita exige texto como quarto argumento")
			}

			if (descritor === 1) {
				process.stdout.write(texto)
			} else {
				process.stderr.write(texto)
			}
			continue
		}

		if (chamada === 0) {
			const descritor = mensagem[2] ?? 0
			if (descritor !== 0) {
				throw new Error("A chamada de leitura exige o descritor 0 (entrada padrão)")
			}

			const texto = readFileSync(0, "utf8")
			mensagem = [estado, 0, texto]
			continue
		}

		throw new Error(`Chamada desconhecida: ${String(chamada)}`)
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
	const arquivo = process.argv[2]

	if (!arquivo) {
		process.stderr.write("Uso: 0 <arquivo.0>\n")
		process.exitCode = 1
	} else {
		try {
			const resultado = await executar_arquivo(arquivo)
			if (resultado?.função !== undefined) {
				executar_máquina(resultado)
			} else {
				process.stdout.write(`${resultado}\n`)
			}
		} catch (erro) {
			process.stderr.write(`${erro.message}\n`)
			process.exitCode = 1
		}
	}
}