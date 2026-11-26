---
title: django-db-portability
summary: Extração e importação de dados agnóstica ao banco para Django, sem pg_dump/mysqldump, com upload opcional para o Google Drive.
repo: Almirante-Ming/django_agnostic_db_manager
status: active
stack: [Python, Django]
featured: true
order: 3
---
Dois management commands, `extract_database` e `import_database`, que fazem tudo pelo próprio ORM do Django (`dumpdata`/`loaddata`, serializers e migrations). Não usa SQL cru nem ferramentas específicas de engine.

Um pacote extraído de PostgreSQL pode ser importado direto num SQLite (ou qualquer engine suportada pelo Django) sem conversão manual. O app não tem models próprios e não cita nenhum app, model ou campo concreto: tudo que é específico do projeto vem de settings, todas opcionais.

```bash
uv add /path/to/django-db-portability
```
