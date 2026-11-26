---
title: Lychee
summary: Toolkit de linha de comando para processar e normalizar CSVs, incluindo validação de códigos NCM.
repo: Almirante-Ming/lychee
status: maintained
stack: [Python]
order: 11
---
Ferramenta CLI em Python 3.13 com módulos encadeados:

1. **Table Fix**: converte para separador `;` com aspas
2. **Regex Replace**: normaliza Unicode para ASCII
3. **NCM Check**: valida códigos NCM contra a base oficial
4. **NCM Valid Generator**: gera NCMs válidos a partir de JSON
5. **Date Fix**: padroniza datas em `yyyy-mm-dd`
6. **Table Out**: remove aspas e valida o CSV final

Roda em Windows e Linux com `python app.py`.
