import os
from pathlib import Path

from dotenv import load_dotenv
from supabase import create_client


BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")


def create_verified_supabase_user(
    email: str,
    password: str,
    full_name: str,
):
    if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
        raise RuntimeError("Supabase server configuration is missing")

    supabase = create_client(
        SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY,
    )

    response = supabase.auth.admin.create_user({
        "email": email.strip().lower(),
        "password": password,
        "email_confirm": True,
        "user_metadata": {
            "full_name": full_name.strip(),
        },
    })

    return response.user