---
title: django-db-portability
summary: Extração e importação de dados agnóstica ao banco para Django, sem pg_dump/mysqldump, com upload opcional para o Google Drive.
repo: Almirante-Ming/django_agnostic_db_manager
status: active
stack: [Python, Django]
featured: true
order: 3
---
App Django com dois management commands, `extract_database` e `import_database`, que exportam e importam os dados pelo próprio ORM do Django (`dumpdata`/`loaddata`, serializers e migrations). Não usa SQL cru, `pg_dump`, `mysqldump` nem nenhuma ferramenta específica de banco: um pacote extraído de PostgreSQL entra direto num SQLite, ou em qualquer engine suportada pelo Django.

O app não tem models próprios e não cita nenhum app, model ou campo concreto. Tudo que é específico do projeto vem de settings, todas opcionais.

## Instalação

```bash
uv add /caminho/para/django-db-portability   # ou: pip install …
```

```python
INSTALLED_APPS = [..., "db_portability"]
```

Única dependência: Django ≥ 6.0, com Python ≥ 3.12.

## Como usar

```bash
# Banco inteiro num .tar.gz portátil (salvo em BASE_DIR/db_extracts/)
python manage.py extract_database

# Só um departamento/tenant (exige DB_PORTABILITY_DEPARTMENTS)
python manage.py extract_database --department vendas

# Também envia o pacote pelo callback configurado (desligado por padrão)
python manage.py extract_database --upload

# Importa no banco para onde este processo aponta, mesmo de outra engine.
# Aplica as migrations pendentes antes e não grava nada pela metade.
python manage.py import_database --input db-extract-<timestamp>.tar.gz

# Valida compatibilidade e conflitos sem gravar
python manage.py import_database --input <pacote> --dry-run
```

O pacote é um `.tar.gz` com um `manifest.json` (escopo, migrations aplicadas, lacunas de schema) e um `data/<app>.json` por app. Na importação, o manifest é comparado com as migrations que o código de destino conhece, e a importação aborta antes de escrever se o pacote vier de um código mais novo.

## Settings principais

| Setting | Para quê |
|---|---|
| `DB_PORTABILITY_DEPARTMENTS` | apps tratados como departamentos (habilita `--department`) |
| `DB_PORTABILITY_SHARED_APP` | app com registros compartilhados entre departamentos |
| `DB_PORTABILITY_PERSON_MODEL` | model "pessoa" que cada departamento herda (multi-table) |
| `DB_PORTABILITY_UPLOAD_CALLBACK` | caminho pontilhado de `callback(path, folder_id=None)`; habilita `--upload` |
| `DB_PORTABILITY_ARCHIVE_PREFIX` | prefixo do nome do pacote |

A exportação **nunca envia dados para fora** sem `--upload`: configurar o callback só torna a opção disponível.
