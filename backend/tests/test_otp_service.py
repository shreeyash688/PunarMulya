import uuid

from datetime import datetime, timedelta, timezone

import pytest

from app.models.email_otp import EmailOTP
from app.services import otp_service


def test_generate_otp_returns_six_digits():
    otp = otp_service.generate_otp()

    assert len(otp) == 6
    assert otp.isdigit()


def test_hash_otp_is_consistent():
    first = otp_service.hash_otp("test@example.com", "123456")
    second = otp_service.hash_otp("test@example.com", "123456")

    assert first == second
    assert first != "123456"


def test_hash_otp_differs_for_different_emails():
    first = otp_service.hash_otp("one@example.com", "123456")
    second = otp_service.hash_otp("two@example.com", "123456")

    assert first != second


def test_create_and_verify_otp(db, monkeypatch):
    monkeypatch.setattr(otp_service, "OTP_SECRET", "test-secret")

    otp = otp_service.create_otp(db, "TEST@example.com")

    record = db.query(EmailOTP).filter_by(
        email="test@example.com"
    ).first()

    assert record is not None
    assert record.otp_hash != otp
    assert record.attempts == 0

    assert otp_service.verify_otp(db, "TEST@example.com", otp) is True

    assert db.query(EmailOTP).filter_by(
        email="test@example.com"
    ).first() is None


def test_wrong_otp_increments_attempts(db, monkeypatch):
    monkeypatch.setattr(otp_service, "OTP_SECRET", "test-secret")

    otp_service.create_otp(db, "test@example.com")

    with pytest.raises(ValueError, match="Invalid OTP"):
        otp_service.verify_otp(db, "test@example.com", "000000")

    record = db.query(EmailOTP).filter_by(
        email="test@example.com"
    ).first()

    assert record.attempts == 1


def test_fifth_wrong_attempt_blocks_verification(db, monkeypatch):
    monkeypatch.setattr(otp_service, "OTP_SECRET", "test-secret")

    otp_service.create_otp(db, "test@example.com")

    record = db.query(EmailOTP).filter_by(
        email="test@example.com"
    ).first()

    record.attempts = 5
    db.commit()

    with pytest.raises(ValueError, match="Maximum OTP attempts exceeded"):
        otp_service.verify_otp(db, "test@example.com", "123456")


def test_resend_cooldown(db, monkeypatch):
    monkeypatch.setattr(otp_service, "OTP_SECRET", "test-secret")

    otp_service.create_otp(db, "test@example.com")

    with pytest.raises(ValueError, match="wait before requesting another OTP"):
        otp_service.create_otp(db, "test@example.com")


def test_expired_otp_is_rejected(db, monkeypatch):
    monkeypatch.setattr(otp_service, "OTP_SECRET", "test-secret")

    otp_service.create_otp(db, "test@example.com")

    record = db.query(EmailOTP).filter_by(
        email="test@example.com"
    ).first()

    record.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db.commit()

    with pytest.raises(ValueError, match="OTP has expired"):
        otp_service.verify_otp(db, "test@example.com", "123456")

    assert db.query(EmailOTP).filter_by(
        email="test@example.com"
    ).first() is None