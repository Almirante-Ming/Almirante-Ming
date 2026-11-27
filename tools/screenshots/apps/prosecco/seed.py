"""Fake data for screenshots: a few users, devices and a display playlist."""
import json
from werkzeug.security import generate_password_hash
from prosecco.app import prosecco
from prosecco.config import db, User_type, User_state, Device_state, CONTROL_FOLDER
from prosecco.models import User, Device

PEOPLE = [
    ("Ana Ribeiro", "ana.ribeiro@exemplo.test", User_type.USER, User_state.ACTIVE),
    ("Bruno Matos", "bruno.matos@exemplo.test", User_type.USER, User_state.ACTIVE),
    ("Carla Nunes", "carla.nunes@exemplo.test", User_type.ADMIN, User_state.ACTIVE),
    ("Diego Prado", "diego.prado@exemplo.test", User_type.USER, User_state.PENDING),
]
with prosecco.app_context():
    if not db.session.query(User).filter(User.email == PEOPLE[0][1]).first():
        for name, email, kind, state in PEOPLE:
            db.session.add(User(name=name, email=email, passphrase=generate_password_hash("demo"), u_type=kind, u_state=state))
        db.session.flush()
        owner = db.session.query(User).filter(User.email == PEOPLE[0][1]).first()
        for i, (locale, group) in enumerate([("Recepção", "geral"), ("Biblioteca", "geral"), ("Bloco B", "eventos")], start=10):
            db.session.add(Device(ip=f"10.0.0.{i}", user_id=owner.id, locale=locale, group=group, a_state=Device_state.ACTIVE))
        db.session.commit()
    with open(f"{CONTROL_FOLDER}/geral.json", "w", encoding="utf-8") as f:
        json.dump([{"file": "demo-1.svg", "type": "image"}, {"file": "demo-2.svg", "type": "image"}], f)
print("seed ok")
