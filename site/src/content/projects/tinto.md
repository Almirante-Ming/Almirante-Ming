---
title: Tinto
summary: API FastAPI + PostgreSQL de agendamento de compromissos, backend self-hosted do app Rose.
repo: Almirante-Ming/Tinto
status: maintained
stack: [Python, FastAPI, PostgreSQL]
featured: true
order: 2
links:
  related: [rose]
---
API de gerenciamento de compromissos em Python 3.12 e PostgreSQL 17, integrada ao app [Rose](/Almirante-Ming/projects/rose/). Vincula datas a compromissos e atividades, que o usuário consulta pelo app, com a ideia de evoluir para notificações via WhatsApp.

```bash
pipx install poetry taskipy && pipx inject poetry poetry-plugin-shell
poetry shell && poetry install
alembic upgrade head
task run
```
