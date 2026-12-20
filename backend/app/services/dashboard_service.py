from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.device import Device
from app.models.scan import Scan
from app.models.material_estimate import MaterialEstimate
from app.models.recycling_record import RecyclingRecord


def get_dashboard_summary(db: Session, user_id):

    # Total registered devices
    total_devices = db.query(Device).filter(
        Device.user_id == user_id
    ).count()

    # Total scans
    total_scans = (
        db.query(Scan)
        .join(Device, Scan.device_id == Device.id)
        .filter(Device.user_id == user_id)
        .count()
    )

    # Scan status summary
    scan_statuses = (
        db.query(Scan.scan_status, func.count(Scan.id))
        .join(Device, Scan.device_id == Device.id)
        .filter(Device.user_id == user_id)
        .group_by(Scan.scan_status)
        .all()
    )

    scan_summary = {
        status: count for status, count in scan_statuses
    }

    # Total estimated material value
    total_material_value = (
        db.query(func.coalesce(func.sum(MaterialEstimate.estimated_value), 0))
        .join(Scan, MaterialEstimate.scan_id == Scan.id)
        .join(Device, Scan.device_id == Device.id)
        .filter(Device.user_id == user_id)
        .scalar()
    )

    # Total recycling records
    total_recycling_records = (
        db.query(RecyclingRecord)
        .join(Device, RecyclingRecord.device_id == Device.id)
        .filter(Device.user_id == user_id)
        .count()
    )

    # Recycling status summary
    recycling_statuses = (
        db.query(
            RecyclingRecord.recycling_status,
            func.count(RecyclingRecord.id)
        )
        .join(Device, RecyclingRecord.device_id == Device.id)
        .filter(Device.user_id == user_id)
        .group_by(RecyclingRecord.recycling_status)
        .all()
    )

    recycling_summary = {
        status: count for status, count in recycling_statuses
    }

    return {
        "total_devices": total_devices,
        "total_scans": total_scans,
        "scan_summary": scan_summary,
        "total_material_value": float(total_material_value),
        "total_recycling_records": total_recycling_records,
        "recycling_summary": recycling_summary,
    }