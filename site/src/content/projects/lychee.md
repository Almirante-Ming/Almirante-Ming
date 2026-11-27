---
title: Lychee
summary: Toolkit de linha de comando para processar e normalizar CSVs, incluindo validação de códigos NCM.
repo: Almirante-Ming/lychee
status: maintained
stack: [Python]
order: 11
---
Ferramenta de linha de comando em Python 3.13 para limpar e validar planilhas CSV, com foco em dados fiscais (códigos NCM). Roda em Windows e Linux e usa só a biblioteca padrão do Python.

## Como usar

O jeito mais simples é o menu interativo, na raiz do projeto:

```text
$ python app.py
========================================
Lychee
========================================

Modulos disponiveis:
------------------------------
1. Preparar Tabela (CSV)
2. Substituir Caracteres (CSV)
3. Verificar NCM's (CSV)
4. Gerar lista de NCM's validos (JSON)
5. Altera formatacao de data (CSV)
6. Prepara p/ importacao (CSV)
7. Abrir pasta de saida
8. Sair
------------------------------
```

Escolhido o módulo, o app pede o caminho do arquivo (dá para arrastar o arquivo para o terminal).

| Opção | Script | O que faz |
|---|---|---|
| 1 | `table_fix.py` | converte para separador `;` com aspas |
| 2 | `regex_replace.py` | normaliza Unicode para ASCII |
| 3 | `ncm_check.py` | valida os códigos NCM contra a lista de válidos |
| 4 | `ncm_valid_generator.py` | gera a lista de NCMs válidos a partir do JSON oficial |
| 5 | `date_fix.py` | padroniza datas em `yyyy-mm-dd` |
| 6 | `table_out.py` | remove aspas e valida o CSV final |

Os módulos foram pensados para rodar **na ordem do menu**. Cada um também roda sozinho:

```bash
# gera os NCMs válidos a partir da tabela vigente (JSON oficial)
python modules/ncm_valid_generator.py tabela_vigente_*.json

# qualquer outro módulo recebe o CSV de entrada
python modules/date_fix.py minha_planilha.csv
```

## Saída

Tudo vai para `./files/`, com um sufixo que diz o que é cada arquivo:

| Arquivo | Conteúdo |
|---|---|
| `*_fixed.csv` | dados processados |
| `*_valid.csv` | registros válidos |
| `*_invalid.csv` | registros rejeitados |
| `*_errors.txt` | relatório de erros |
