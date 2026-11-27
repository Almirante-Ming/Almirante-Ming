"""Fake data for screenshots. Run with: manage.py shell < seed.py"""
import datetime as dt
from core.models import User
from iteo.models import IteoPerson, IteoRoom, IteoDiscipline, IteoDiary

if not User.objects.filter(username="demo").exists():
    User.objects.create_superuser("demo", "demo@exemplo.test", "demo-pass-123")

people = [
    ("Ana Ribeiro", "female"), ("Bruno Matos", "male"), ("Carla Nunes", "female"),
    ("Diego Prado", "male"), ("Elisa Campos", "female"), ("Fábio Lima", "male"),
    ("Gabriela Rocha", "female"), ("Hugo Alves", "male"),
]
made = []
for i, (name, gender) in enumerate(people):
    p, _ = IteoPerson.objects.get_or_create(
        cpf=f"000.000.000-{i:02d}",
        defaults=dict(
            name=name, phone=f"+55 00 90000-00{i:02d}", gender=gender, dt_birth=dt.date(1990 + i, 3, 1 + i),
            email=f"pessoa{i}@exemplo.test", addres="Rua Exemplo", a_number=str(100 + i), a_setor="Centro",
            a_city="Cidade Exemplo", a_uf="MS", a_cep="00000-000", m_status="single", course_cicle="Ciclo I",
        ),
    )
    made.append(p)

room, _ = IteoRoom.objects.get_or_create(
    name="Turma A — Ciclo I", defaults=dict(course="Teologia Básica", main_teacher=made[0], semester=dt.date(2026, 2, 2))
)
IteoRoom.objects.get_or_create(name="Turma B — Ciclo II", defaults=dict(course="Teologia Avançada", main_teacher=made[1], semester=dt.date(2026, 8, 3)))
for order, title in enumerate(["Introdução Bíblica", "História da Igreja", "Hermenêutica"], start=1):
    IteoDiscipline.objects.get_or_create(room=room, name=title, defaults=dict(order=order))

start = dt.date(2026, 9, 7)
for w in range(5):
    d = start + dt.timedelta(weeks=w)
    IteoDiary.objects.get_or_create(
        room_id=room, dt_init=d,
        defaults=dict(dt_end=d, name=f"Aula {w + 1}", enrolled_students=8, present_students=6 + (w % 3), absent_students=2 - (w % 3), visitors=w % 2),
    )
print("seed ok", IteoPerson.objects.count(), IteoRoom.objects.count(), IteoDiary.objects.count())
