#! /usr/bin/env node

import { realpathSync } from "node:fs"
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
			process.exitCode = typeof mensagem[2] === "number" ? mensagem[2] : 0
			return
		}

		if (chamada === 1) {
			const descritor = mensagem[2]
			if (descritor !== 1) {
				throw new Error("Somente escrever para a saída padrão é suportado")
			}

			const texto = typeof mensagem[3] === "string" ? mensagem[3] : String(mensagem[3] ?? "")
			process.stdout.write(texto)
			continue
		}

		throw new Error(`Comando não suportado: ${chamada}`)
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