import os
import smtplib

from email.message import EmailMessage
from pathlib import Path

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")

SMTP_EMAIL = os.getenv("SMTP_EMAIL")
SMTP_APP_PASSWORD = os.getenv("SMTP_APP_PASSWORD")


def send_otp_email(recipient_email: str, otp: str) -> bool:
    """
    Send an email verification OTP using Gmail SMTP.
    """

    if not SMTP_EMAIL or not SMTP_APP_PASSWORD:
        raise RuntimeError("Gmail SMTP is not configured")

    message = EmailMessage()

    message["Subject"] = "PunarMulya - Email Verification OTP"
    message["From"] = SMTP_EMAIL
    message["To"] = recipient_email

    message.set_content(
        f"""
Hello,

Welcome to PunarMulya!

Your email verification OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

If you did not request this verification, ignore this email.

Regards,
PunarMulya Team
"""
    )

    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as server:
            server.starttls()
            server.login(SMTP_EMAIL, SMTP_APP_PASSWORD)
            server.send_message(message)

        return True

    except (smtplib.SMTPException, OSError) as exc:
        raise RuntimeError("Unable to send verification email") from exc