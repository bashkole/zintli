from uuid import UUID

from fastapi import APIRouter, Depends, File, Query, UploadFile, HTTPException, status
from fastapi.responses import Response
from app.core.deps import CurrentUser, DbSession
from app.services import product_service
from app.schemas.product import ProductCreate, ProductUpdate

router = APIRouter(prefix="/ingredients", tags=["ingredients"])


@router.get("")
def list_ingredients(
    db: DbSession,
    current_user: CurrentUser,
    search: str | None = Query(None),
    category: str | None = Query(None),
    includeInactive: bool = Query(False),
    organizationId: UUID | None = Query(None, description="Scope ingredients to this organization (must be user's org)"),
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
):
    org_id = current_user.organization_id
    if organizationId is not None:
        if organizationId != org_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Can only list ingredients for your organization",
            )
        org_id = organizationId
    return product_service.list_products(
        db,
        organization_id=org_id,
        search=search,
        category=category,
        include_inactive=includeInactive,
        page=page,
        limit=limit,
    )


@router.get("/units")
def list_units():
    return product_service.list_units()


@router.get("/export/catalogue")
def export_ingredients_catalogue(
    db: DbSession,
    current_user: CurrentUser,
    includeInactive: bool = Query(False),
):
    content = product_service.export_ingredients_catalogue(
        db,
        organization_id=current_user.organization_id,
        include_inactive=includeInactive,
    )
    return Response(
        content=content,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="ingredients-catalogue.csv"'},
    )


@router.post("/import/catalogue")
async def import_ingredients_catalogue(
    db: DbSession,
    current_user: CurrentUser,
    file: UploadFile = File(...),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        return {"created": 0, "updated": 0, "errors": [], "message": "Please upload a CSV file"}
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        return {"created": 0, "updated": 0, "errors": [], "message": "File too large (max 5MB)"}
    return product_service.import_ingredients_catalogue(
        db,
        organization_id=current_user.organization_id,
        content=content,
    )


@router.get("/{product_id}")
def get_ingredient(
    product_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    return product_service.get_product(db, product_id, current_user.organization_id)


@router.post("")
def create_ingredient(
    body: ProductCreate,
    db: DbSession,
    current_user: CurrentUser,
):
    return product_service.create_product(
        db,
        organization_id=current_user.organization_id,
        name=body.name,
        category=body.category,
        unit=body.unit,
        description=body.description,
        sku=body.sku,
        barcode=body.barcode,
        tax_type=body.tax_type,
        upc=body.upc,
        package_variants=body.package_variants,
        unit_equivalency=body.unit_equivalency,
        nutritional_info=body.nutritional_info,
        pack_size=body.pack_size,
        cost_per_pack=body.cost_per_pack,
        pack_unit=body.pack_unit,
        preferred_unit=body.preferred_unit,
        preferred_supplier_id=body.preferred_supplier_id,
    )


def _update_ingredient_impl(
    product_id: UUID,
    body: ProductUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return product_service.update_product(
        db,
        product_id=product_id,
        organization_id=current_user.organization_id,
        name=body.name,
        description=body.description,
        category=body.category,
        sku=body.sku,
        unit=body.unit,
        is_active=body.is_active,
        barcode=body.barcode,
        tax_type=body.tax_type,
        upc=body.upc,
        package_variants=body.package_variants,
        unit_equivalency=body.unit_equivalency,
        nutritional_info=body.nutritional_info,
        pack_size=body.pack_size,
        cost_per_pack=body.cost_per_pack,
        pack_unit=body.pack_unit,
        preferred_unit=body.preferred_unit,
        preferred_supplier_id=body.preferred_supplier_id,
    )


@router.put("/{product_id}")
def update_ingredient_put(
    product_id: UUID,
    body: ProductUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return _update_ingredient_impl(product_id, body, db, current_user)


@router.patch("/{product_id}")
def update_ingredient(
    product_id: UUID,
    body: ProductUpdate,
    db: DbSession,
    current_user: CurrentUser,
):
    return _update_ingredient_impl(product_id, body, db, current_user)


@router.delete("/{product_id}")
def delete_ingredient(
    product_id: UUID,
    db: DbSession,
    current_user: CurrentUser,
):
    product_service.delete_product(db, product_id, current_user.organization_id)
    return {"message": "Deleted"}
