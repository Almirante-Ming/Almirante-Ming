# Build context: the prosecco checkout. Extra files come from tools/screenshots/apps/prosecco
# via the shots/ dir that run.sh does not know about, so they are inlined below.
FROM python:3.12.10-slim
WORKDIR /app
COPY requerements.txt .
# requerements.txt lacks redis and flask-talisman, which pyproject.toml declares.
RUN pip install --no-cache-dir -r requerements.txt "redis>=6.2,<7" "flask-talisman>=1.1,<2"
COPY . .
# Throwaway config: SQLite in the container, no Redis (the limiter falls back to memory).
ENV DATABASE_URL=sqlite:////app/prosecco/data/shots.db \
    FLASK_APP=prosecco.app:prosecco \
    FLASK_ENV=development \
    SECRET_KEY=screenshots-only-not-a-secret \
    PYTHONPATH=/app
RUN mkdir -p prosecco/data prosecco/static/img/uploads
COPY --from=shots seed.py /app/shots_seed.py
COPY --from=shots demo-1.svg demo-2.svg /app/prosecco/static/img/uploads/
CMD flask --app prosecco.app:prosecco db upgrade && python shots_seed.py && flask --app prosecco.app:prosecco run --host 0.0.0.0 --port 5000
