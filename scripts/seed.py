"""Seed demo accounts and 5 synthetic patients. Safe to run more than once.

Credentials come only from environment variables / .env (SEED_*), never from code.
Patients are synthetic pseudonymous codes with no real-world identity.

Usage (from the repo root, after `alembic upgrade head`):
    .venv\\Scripts\\python scripts\\seed.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from pydantic_settings import BaseSettings, SettingsConfigDict  # noqa: E402

from app.core import patient_codes  # noqa: E402
from app.core.config import BACKEND_ROOT, REPO_ROOT, DatabaseSettings  # noqa: E402
from app.core.database import Database  # noqa: E402
from app.core.security import PasswordHasher  # noqa: E402
from app.models import Patient, User  # noqa: E402
from app.models.enums import Role, Sex  # noqa: E402
from app.repositories import PatientRepository, UserRepository  # noqa: E402


class SeedSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(REPO_ROOT / ".env", BACKEND_ROOT / ".env"), extra="ignore")
    seed_admin_email: str
    seed_admin_password: str
    seed_specialist_email: str
    seed_specialist_password: str
    seed_health_worker_email: str
    seed_health_worker_password: str


def _demo_code(body: str) -> str:
    """Fixed, valid codes (same format and check character as app-generated ones), so re-running is safe."""
    return f"{patient_codes.PREFIX}{body}{patient_codes.check_character(body)}"


# Fictional name: the deployment context is primary health centres in general, not a named place.
DEMO_FACILITY = "Health Centre A"
OLD_FACILITY = "Demo Health Centre A"  # earlier seeds used this; renamed below so the app never calls itself a demo

SYNTHETIC_PATIENTS = [
    (_demo_code("DEMA2"), 1961, Sex.FEMALE, True),
    (_demo_code("DEMB3"), 1975, Sex.MALE, True),
    (_demo_code("DEMC4"), 1958, Sex.FEMALE, False),
    (_demo_code("DEMD5"), 1989, Sex.MALE, True),
    (_demo_code("DEME6"), 1970, Sex.OTHER, None),
]


def main() -> int:
    seed = SeedSettings()
    if "change-me" in {seed.seed_admin_password, seed.seed_specialist_password, seed.seed_health_worker_password}:
        print("Seed passwords are still placeholders. Run scripts/init_env.py or edit .env first.")
        return 1
    hasher = PasswordHasher()
    database = Database(DatabaseSettings().database_url)
    for session in database.session():
        users = UserRepository(session)
        accounts = {}
        for role, email, password, name in [
            (Role.ADMIN, seed.seed_admin_email, seed.seed_admin_password, "Administrator"),
            (Role.SPECIALIST, seed.seed_specialist_email, seed.seed_specialist_password, "Specialist"),
            (Role.HEALTH_WORKER, seed.seed_health_worker_email, seed.seed_health_worker_password, "Health Worker"),
        ]:
            user = users.by_email(email)
            if user is None:
                user = users.add(User(email=email.lower(), full_name=name, role=role,
                                      password_hash=hasher.hash(password),
                                      facility=DEMO_FACILITY))
                print(f"created {role.value}: {email}")
            else:
                print(f"exists  {role.value}: {email}")
                if user.full_name != name:  # existing (hosted) accounts pick up the current seeded name
                    print(f"renamed {role.value}: {user.full_name!r} -> {name!r}")
                    user.full_name = name
                if user.facility == OLD_FACILITY:  # only the old seeded value; a facility an admin set is kept
                    user.facility = DEMO_FACILITY
            if role == Role.SPECIALIST and not user.specialties:
                user.specialties = ["general", "dr", "glaucoma", "cataract"]  # so the demo queue routes every case
            accounts[role] = user

        patients = PatientRepository(session)
        for code, year, sex, diabetic in SYNTHETIC_PATIENTS:
            if patients.by_code(code) is None:
                patients.add(Patient(code=code, year_of_birth=year, sex=sex, has_diabetes=diabetic,
                                     created_by_id=accounts[Role.HEALTH_WORKER].id))
                print(f"created patient {code}")
        session.commit()
    return 0


if __name__ == "__main__":
    sys.exit(main())
