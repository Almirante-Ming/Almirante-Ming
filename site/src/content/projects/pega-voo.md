---
title: Pega Voo
summary: Sistema de reserva de passagens aéreas com FastAPI, Celery e Redis no backend e Nuxt 3 no frontend.
repo: Almirante-Ming/Pega_voo
status: maintained
stack: [Python, FastAPI, Vue, Nuxt, PostgreSQL, Redis, Docker]
order: 5
---
Projeto de extensão: sistema de reserva de passagens.

- **Backend:** Python 3.12, FastAPI, PostgreSQL, Celery e Redis. O Celery cuida de e-mails e códigos OTP para recuperação de conta.
- **Frontend:** Nuxt 3 e TailwindCSS.
- **Docs:** DER, modelo ER e atas de reunião.

Sobe inteiro com `docker-compose up -d`, e as migrações rodam via `alembic upgrade head`.
