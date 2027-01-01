from app.schemas.auth import RegisterRequest, VerifyOTPRequest

from app.services.otp_service import (
    create_otp,
    verify_otp,
    delete_otp,
)

from app.services.email_service import send_otp_email

from app.services.supabase_auth_service import (
    create_verified_supabase_user,
)
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.connection import get_db
from app.schemas.user import UserProfileCreate, UserResponse
from app.schemas.device import DeviceCreate, DeviceResponse
from app.services.user_service import (
    create_user_profile,
    get_user_by_id,
)
from app.services.device_service import (
    create_device,
    get_device_by_id,
    get_user_devices,
    update_device,
    delete_device,
)
from app.schemas.scan import ScanCreate, ScanResponse

from app.services.scan_service import (
    create_scan,
    get_scan_by_id,
    get_user_scans,
    mark_scan_processing,
    update_scan_results,
    mark_scan_failed,
)
from app.schemas.material_estimate import MaterialEstimateResponse

from app.services.material_estimate_service import (
    get_scan_estimates,
    get_material_estimate_by_id,
)
from app.schemas.recycler import RecyclerCreate, RecyclerResponse

from app.services.recycler_service import (
    get_verified_recyclers,
    get_recycler_by_id,
    search_recyclers_by_city,
    create_recycler,
    register_shop_for_user,
    get_user_shop,
    verify_recycler,
)
from app.schemas.recycling_record import (
    RecyclingRecordCreate,
    RecyclingRecordResponse,
    RecyclingStatusUpdate,
)

from app.services.recycling_record_service import (
    create_recycling_record,
    get_recycling_record_by_id,
    get_device_recycling_records,
    update_recycling_status,
)
from app.services.dashboard_service import get_dashboard_summary
import os

from fastapi import UploadFile, File

from app.services.image_processing_service import validate_and_save_image
from app.services.ai_detection_service import detect_components
from app.services.material_processing_service import (
    process_detected_components,
)
api_router = APIRouter()


# ---------------- AUTHENTICATION ----------------

@api_router.get("/auth/me")
async def get_authenticated_user(
    current_user: dict = Depends(get_current_user),
):
    return {
        "message": "Authentication successful",
        "user": {
            "id": current_user["id"],
            "email": current_user["email"],
        },
    }

@api_router.post("/auth/register", status_code=status.HTTP_202_ACCEPTED)
def register_user(
    registration: RegisterRequest,
    db: Session = Depends(get_db),
):
    email = str(registration.email).strip().lower()

    try:
        otp = create_otp(db, email)

        send_otp_email(
            recipient_email=email,
            otp=otp,
        )

        return {
            "message": "Verification OTP sent successfully",
            "email": email,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(exc),
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )
@api_router.post("/auth/verify-otp", status_code=status.HTTP_201_CREATED)
def verify_registration_otp(
    verification: VerifyOTPRequest,
    db: Session = Depends(get_db),
):
    email = str(verification.email).strip().lower()

    # Step 1: Verify OTP without deleting it.
    try:
        verify_otp(
            db=db,
            email=email,
            otp=verification.otp,
            delete_after_verification=False,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )
    

    # Step 2: Create the confirmed Supabase account.
    try:
        user = create_verified_supabase_user(
            email=email,
            password=verification.password,
            full_name=verification.full_name,
        )
    except Exception as exc:
        print(
            f"Supabase registration failed: "
            f"{type(exc).__name__}: {str(exc)}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account creation failed. This email may already be registered. Please sign in or use another email.",
        )
        # Step 3: Delete OTP after successful account creation.
        delete_otp(db, email)

    # Step 4: Return success response.
    return {
        "message": "Email verified and account created successfully",
        "user_id": str(user.id),
        "email": email,
    }
# ---------------- USER PROFILE ----------------

@api_router.post(
    "/users/profile",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_profile(
    profile_data: UserProfileCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return create_user_profile(
            db=db,
            user_id=UUID(current_user["id"]),
            full_name=profile_data.full_name,
            email=current_user["email"],
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))


@api_router.get("/users/me", response_model=UserResponse)
def get_my_profile(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = get_user_by_id(db, UUID(current_user["id"]))

    if not user:
        raise HTTPException(status_code=404, detail="User profile not found")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Your account is inactive")

    return user

    # Step 3: Delete OTP after successful account creation.
    delete_otp(db, email)

    # Step 4: Return success response.
    return {
        "message": "Email verified and account created successfully",
        "user_id": str(user.id),
        "email": email,
    }
# ---------------- DEVICE MANAGEMENT ----------------

@api_router.post(
    "/devices/",
    response_model=DeviceResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_device(
    device_data: DeviceCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = UUID(current_user["id"])

    try:
        return create_device(
            db=db,
            user_id=user_id,
            device_data=device_data.model_dump(),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@api_router.get("/devices/", response_model=list[DeviceResponse])
def list_my_devices(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_user_devices(db, UUID(current_user["id"]))


@api_router.get("/devices/{device_id}", response_model=DeviceResponse)
def get_my_device(
    device_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    device = get_device_by_id(
        db=db,
        device_id=device_id,
        user_id=UUID(current_user["id"]),
    )

    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    return device


@api_router.put("/devices/{device_id}", response_model=DeviceResponse)
def edit_my_device(
    device_id: UUID,
    device_data: DeviceCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        device = update_device(
            db=db,
            device_id=device_id,
            user_id=UUID(current_user["id"]),
            device_data=device_data.model_dump(exclude_unset=True),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    return device


@api_router.delete("/devices/{device_id}")
def remove_my_device(
    device_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        deleted = delete_device(
            db=db,
            device_id=device_id,
            user_id=UUID(current_user["id"]),
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))

    if not deleted:
        raise HTTPException(status_code=404, detail="Device not found")

    return {"message": "Device deleted successfully"}

# ---------------- DEVICE SCANNING ----------------

@api_router.post(
    "/scans/",
    response_model=ScanResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_scan(
    scan_data: ScanCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scan = create_scan(
        db=db,
        device_id=scan_data.device_id,
        user_id=UUID(current_user["id"]),
    )

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Device not found",
        )

    return scan


@api_router.get("/scans/", response_model=list[ScanResponse])
def list_my_scans(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_user_scans(
        db=db,
        user_id=UUID(current_user["id"]),
    )


@api_router.get("/scans/{scan_id}", response_model=ScanResponse)
def get_my_scan(
    scan_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scan = get_scan_by_id(
        db=db,
        scan_id=scan_id,
        user_id=UUID(current_user["id"]),
    )

    if not scan:
        raise HTTPException(
            status_code=404,
            detail="Scan not found",
        )

    return scan
    # ---------------- MATERIAL ESTIMATION ----------------

@api_router.get(
    "/material-estimates/scan/{scan_id}",
    response_model=list[MaterialEstimateResponse],
)
def get_estimates_for_scan(
    scan_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = UUID(current_user["id"])

    scan = get_scan_by_id(
        db=db,
        scan_id=scan_id,
        user_id=user_id,
    )

    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    return get_scan_estimates(
        db=db,
        scan_id=scan_id,
        user_id=user_id,
    )


@api_router.get(
    "/material-estimates/{estimate_id}",
    response_model=MaterialEstimateResponse,
)
def get_my_material_estimate(
    estimate_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    estimate = get_material_estimate_by_id(
        db=db,
        estimate_id=estimate_id,
        user_id=UUID(current_user["id"]),
    )

    if not estimate:
        raise HTTPException(
            status_code=404,
            detail="Material estimate not found",
        )

    return estimate
    # ---------------- RECYCLER MANAGEMENT ----------------

@api_router.get(
    "/recyclers/",
    response_model=list[RecyclerResponse],
)
def list_recyclers(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_verified_recyclers(db)


@api_router.get(
    "/recyclers/search",
    response_model=list[RecyclerResponse],
)
def search_recyclers(
    city: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return search_recyclers_by_city(db, city)
@api_router.get(
    "/recyclers/my-shop",
    response_model=RecyclerResponse,
)
def get_my_shop(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    shop = get_user_shop(
        db=db,
        user_id=UUID(current_user["id"]),
    )

    if not shop:
        raise HTTPException(
            status_code=404,
            detail="You have not registered a shop yet",
        )

    return shop

@api_router.get(
    "/recyclers/{recycler_id}",
    response_model=RecyclerResponse,
)
def get_recycler(
    recycler_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    recycler = get_recycler_by_id(db, recycler_id)

    if not recycler:
        raise HTTPException(status_code=404, detail="Recycler not found")

    return recycler


@api_router.post(
    "/recyclers/",
    response_model=RecyclerResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_recycler(
    recycler_data: RecyclerCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return create_recycler(
            db=db,
            recycler_data=recycler_data.model_dump(),
            admin_user_id=UUID(current_user["id"]),
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
@api_router.post(
    "/recyclers/register-shop",
    response_model=RecyclerResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_my_shop(
    shop_data: RecyclerCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return register_shop_for_user(
            db=db,
            shop_data=shop_data.model_dump(),
            user_id=UUID(current_user["id"]),
        )

    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

@api_router.patch(
    "/recyclers/{recycler_id}/verify",
    response_model=RecyclerResponse,
)
def update_recycler_verification(
    recycler_id: UUID,
    is_verified: bool,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        recycler = verify_recycler(
            db=db,
            recycler_id=recycler_id,
            admin_user_id=UUID(current_user["id"]),
            is_verified=is_verified,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))

    if not recycler:
        raise HTTPException(status_code=404, detail="Recycler not found")

    return recycler
    # ---------------- RECYCLING RECORD MANAGEMENT ----------------

@api_router.post(
    "/recycling-records/",
    response_model=RecyclingRecordResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_recycling_handover(
    record_data: RecyclingRecordCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        record = create_recycling_record(
            db=db,
            user_id=UUID(current_user["id"]),
            record_data=record_data.model_dump(),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if not record:
        raise HTTPException(status_code=404, detail="Device not found")

    return record


@api_router.get(
    "/recycling-records/device/{device_id}",
    response_model=list[RecyclingRecordResponse],
)
def list_device_recycling_records(
    device_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = get_device_recycling_records(
        db=db,
        device_id=device_id,
        user_id=UUID(current_user["id"]),
    )
    return records


@api_router.get(
    "/recycling-records/{record_id}",
    response_model=RecyclingRecordResponse,
)
def get_my_recycling_record(
    record_id: UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = get_recycling_record_by_id(
        db=db,
        record_id=record_id,
        user_id=UUID(current_user["id"]),
    )

    if not record:
        raise HTTPException(status_code=404, detail="Recycling record not found")

    return record


@api_router.patch(
    "/recycling-records/{record_id}/status",
    response_model=RecyclingRecordResponse,
)
def change_recycling_status(
    record_id: UUID,
    status_data: RecyclingStatusUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        record = update_recycling_status(
            db=db,
            record_id=record_id,
            recycling_status=status_data.recycling_status,
            actor_user_id=UUID(current_user["id"]),
            certificate_url=status_data.certificate_url,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if not record:
        raise HTTPException(status_code=404, detail="Recycling record not found")

    return record
    # ---------------- DASHBOARD SUMMARY ----------------

@api_router.get("/dashboard/summary")
def get_my_dashboard(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_dashboard_summary(
        db=db,
        user_id=UUID(current_user["id"]),
    )
    # ---------------- IMAGE ANALYSIS ----------------

@api_router.post("/scans/{scan_id}/analyze")
async def analyze_device_image(
    scan_id: UUID,
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = UUID(current_user["id"])
    temp_path = None
    scan_completed = False

    try:
        scan = get_scan_by_id(
            db=db,
            scan_id=scan_id,
            user_id=user_id,
        )

        if not scan:
            raise HTTPException(
                status_code=404,
                detail="Scan not found",
            )

        # Validate image before changing scan status
        temp_path = validate_and_save_image(image)

        # Change status to processing
        mark_scan_processing(
            db=db,
            scan_id=scan_id,
            user_id=user_id,
        )

        # Run AI detection
        detection_results = detect_components(temp_path)

        # Save AI results in PostgreSQL
        updated_scan = update_scan_results(
            db=db,
            scan_id=scan_id,
            detection_results=detection_results,
            model_version="yolov8",
            user_id=user_id,
            is_system=True,
        )
        scan_completed = True
        material_result = process_detected_components(
            db=db,
            scan_id=scan_id,
            user_id=user_id,
            detections=detection_results,
        )


        return {
            "message": "Image analysis and material estimation completed successfully",
            "scan": updated_scan,
            "material_estimation": material_result,
        }

    except HTTPException:
        raise

    except NotImplementedError:
        mark_scan_failed(
            db=db,
            scan_id=scan_id,
            error_message="YOLOv8 model integration is pending.",
            user_id=user_id,
            is_system=True,
        )

        raise HTTPException(
            status_code=501,
            detail="YOLOv8 model integration is pending.",
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:
        if not scan_completed:
            mark_scan_failed(
                db=db,
                scan_id=scan_id,
                error_message="Image analysis failed.",
                user_id=user_id,
                is_system=True,
        )

        raise HTTPException(
            status_code=500,
            detail="Image analysis or material estimation failed.",
        )
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

        await image.close()