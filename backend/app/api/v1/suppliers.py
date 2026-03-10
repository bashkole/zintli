from uuid import UUID
import os
import shutil
from pathlib import Path

from fastapi import APIRouter, Depends, File, Query, HTTPException, UploadFile, status
from app.core.deps import CurrentUser, DbSession
from app.services import supplier_service
from app.schemas.supplier import (
    SupplierCreate,
    SupplierUpdate,
    SupplierAccountCreate,
    SupplierAccountUpdate,
)

router = APIRouter(prefix="/suppliers", tags=["suppliers"])

# Configure upload settings
UPLOAD_DIR = Path("/var/www/vhosts/zintli.app/httpdocs/uploads/suppliers")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB


@router.get("")
def list_suppliers(
    db: DbSession,
    current_user: CurrentUser,
    search: str | None = Query(None),
    includeInactive: bool = Query(False),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    if current_user.organization_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User has no organization",
        )
    return supplier_service.list_suppliers(
        db,
        organization_id=current_user.organization_id,
        search=search,
        include_inactive=includeInactive,
        page=page,
        limit=limit,
    )


@router.get("/{supplier_id}")
def get_supplier(
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.get_supplier(db, supplier_id, current_user.organization_id)


@router.post("")
def create_supplier(
    body: SupplierCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.create_supplier(
        db,
        organization_id=current_user.organization_id,
        name=body.name,
        contact_person=body.contact_person,
        email=body.email,
        phone=body.phone,
        address=body.address,
        notes=body.notes,
        description=body.description,
        is_active=body.is_active,
        opening_hours=body.opening_hours,
        logo_uri=body.logo_uri,
        color=body.color,
    )


@router.put("/{supplier_id}")
def update_supplier(
    supplier_id: UUID,
    body: SupplierUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.update_supplier(
        db,
        supplier_id=supplier_id,
        organization_id=current_user.organization_id,
        name=body.name,
        contact_person=body.contact_person,
        email=body.email,
        phone=body.phone,
        address=body.address,
        notes=body.notes,
        description=body.description,
        is_active=body.is_active,
        opening_hours=body.opening_hours,
        logo_uri=body.logo_uri,
        color=body.color,
    )


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    supplier_service.delete_supplier(db, supplier_id, current_user.organization_id)
    return {"message": "Deleted"}


@router.post("/{supplier_id}/accounts")
def add_account(
    supplier_id: UUID,
    body: SupplierAccountCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.add_supplier_account(
        db,
        supplier_id=supplier_id,
        organization_id=current_user.organization_id,
        location_id=body.location_id,
        account_number=body.account_number,
        credit_terms=body.credit_terms,
        is_active=body.is_active,
    )


@router.put("/{supplier_id}/accounts/{account_id}")
def update_account(
    supplier_id: UUID,
    account_id: UUID,
    body: SupplierAccountUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return supplier_service.update_supplier_account(
        db,
        supplier_id=supplier_id,
        account_id=account_id,
        organization_id=current_user.organization_id,
        account_number=body.account_number,
        credit_terms=body.credit_terms,
        is_active=body.is_active,
    )


@router.delete("/{supplier_id}/accounts/{account_id}")
def delete_account(
    supplier_id: UUID,
    account_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    supplier_service.delete_supplier_account(db, supplier_id, account_id, current_user.organization_id)
    return {"message": "Deleted"}


@router.post("/{supplier_id}/logo")
async def upload_supplier_logo(
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
    file: UploadFile = File(...),
):
    """
    Upload a logo image for a supplier.
    Returns the URL of the uploaded image.
    """
    # Validate file type
    content_type = file.content_type or ""
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type. Allowed types: {', '.join(ALLOWED_IMAGE_TYPES)}"
        )

    # Read file content to check size
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large. Maximum size: {MAX_FILE_SIZE / 1024 / 1024}MB"
        )

    # Generate unique filename
    file_ext = os.path.splitext(file.filename or "")[1].lower()
    if not file_ext:
        # Map content type to extension
        ext_map = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/gif": ".gif",
            "image/webp": ".webp",
        }
        file_ext = ext_map.get(content_type, ".jpg")

    unique_filename = f"{supplier_id}_{os.urandom(8).hex()}{file_ext}"
    file_path = UPLOAD_DIR / unique_filename

    # Save file
    with open(file_path, "wb") as f:
        f.write(content)

    # Construct URL (using relative path for now, can be configured for CDN)
    logo_url = f"/uploads/suppliers/{unique_filename}"

    # Update supplier with logo URL
    updated_supplier = supplier_service.update_supplier(
        db,
        supplier_id=supplier_id,
        organization_id=current_user.organization_id,
        logo_uri=logo_url,
    )

    return {
        "logo_url": logo_url,
        "supplier": updated_supplier,
    }


@router.delete("/{supplier_id}/logo")
def delete_supplier_logo(
    supplier_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    """
    Remove the logo from a supplier.
    """
    # Get current supplier to find logo
    supplier = supplier_service.get_supplier(db, supplier_id, current_user.organization_id)
    logo_uri = supplier.get("logoUri")

    if logo_uri:
        # Extract filename from URL
        filename = os.path.basename(logo_uri)
        file_path = UPLOAD_DIR / filename

        # Delete file if it exists
        if file_path.exists():
            file_path.unlink()

    # Update supplier to remove logo URL
    updated_supplier = supplier_service.update_supplier(
        db,
        supplier_id=supplier_id,
        organization_id=current_user.organization_id,
        logo_uri=None,
    )

    return {
        "message": "Logo deleted",
        "supplier": updated_supplier,
    }
