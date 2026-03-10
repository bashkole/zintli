from uuid import UUID, uuid4
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status, Request
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func
from pydantic import BaseModel

from app.core.deps import get_db, get_current_user
from app.db.utils import org_id_eq
from app.schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductListOut,
    ProductDetailOut,
    ProductOrganizationOut,
    ProductBarcodeOut,
    ProductUnitConversionOut,
    ProductUnlockRequest,
    ProductLockRequest,
    ProductChangeHistoryOut,
)
from app.schemas.location_product import (
    LocationProductCreate,
    LocationProductUpdate,
    LocationProductResponse,
    LocationProductWithDetails,
)
from app.schemas.supplier_product_pricing import (
    SupplierProductPricingCreate,
    SupplierProductPricingUpdate,
    SupplierProductPricingResponse,
    SupplierProductPricingWithDetails,
    PricingHistoryFilter,
)
from app.schemas.product_with_supplier import ProductWithSupplierOut, SupplierProductInfo
from app.services.permission_service import (
    PermissionService,
    require_organization_access,
    require_super_admin,
    require_location_access,
)
from app.services.ingredient_pool_service import IngredientPoolService
from app.services.pricing_service import PricingService
from app.models.product import Product, ProductOrganization, ProductBarcode, ProductUnitConversion, ProductChangeHistory
from app.models.location_product import LocationProduct
from app.models.supplier_product_pricing import SupplierProductPricing
from app.models.user import User
from app.models.user_location_assignment import UserLocationAssignment

router = APIRouter(prefix="/ingredients", tags=["ingredients"])


class LocationProductAllocateRequest(BaseModel):
    product_id: UUID
    organization_id: UUID | None = None
    notes: str | None = None


def _normalized_unit(value: str | None) -> str:
    return (value or "").strip().lower()


def _convert_quantity(quantity: float, from_unit: str | None, to_unit: str | None, unit_equivalency: dict | None = None) -> float | None:
    """Convert quantity between units using direct metric mappings, then product equivalency if provided."""
    from_u = _normalized_unit(from_unit)
    to_u = _normalized_unit(to_unit)

    if quantity <= 0:
        return None
    if not from_u or not to_u:
        return None
    if from_u == to_u:
        return quantity

    direct_conversions = {
        ("kg", "g"): 1000.0,
        ("g", "kg"): 0.001,
        ("l", "ml"): 1000.0,
        ("ml", "l"): 0.001,
    }
    factor = direct_conversions.get((from_u, to_u))
    if factor is not None:
        return quantity * factor

    if isinstance(unit_equivalency, dict):
        base_unit = _normalized_unit(unit_equivalency.get("base_unit"))
        eq_unit = _normalized_unit(unit_equivalency.get("equivalent_unit"))
        try:
            base_qty = float(unit_equivalency.get("base_quantity") or 0)
            eq_qty = float(unit_equivalency.get("equivalent_quantity") or 0)
        except Exception:
            base_qty = 0
            eq_qty = 0

        if base_qty > 0 and eq_qty > 0:
            if from_u == base_unit and to_u == eq_unit:
                return quantity * (eq_qty / base_qty)
            if from_u == eq_unit and to_u == base_unit:
                return quantity * (base_qty / eq_qty)

    return None


def _compute_cost_fields(
    *,
    pack_size: float | None,
    cost_per_pack: float | None,
    pack_unit: str | None,
    preferred_unit: str | None,
    yield_percent: float | None,
    unit_equivalency: dict | None,
) -> tuple[float | None, float | None]:
    """Returns (calculated_unit_cost, usable_unit_cost)."""
    if not pack_size or not cost_per_pack:
        return (None, None)

    converted_pack_qty = _convert_quantity(
        float(pack_size),
        pack_unit,
        preferred_unit,
        unit_equivalency,
    )
    effective_pack_qty = converted_pack_qty if converted_pack_qty and converted_pack_qty > 0 else float(pack_size)
    if effective_pack_qty <= 0:
        return (None, None)

    calculated_unit_cost = float(cost_per_pack) / effective_pack_qty

    if yield_percent is None:
        return (calculated_unit_cost, None)

    try:
        y = float(yield_percent)
    except Exception:
        return (calculated_unit_cost, None)

    if y <= 0 or y > 100:
        return (calculated_unit_cost, None)

    usable_unit_cost = calculated_unit_cost / (y / 100.0)
    return (calculated_unit_cost, usable_unit_cost)


def _resolve_primary_barcode(product: Product, organization_id: UUID | None = None) -> str | None:
    """Resolve best primary barcode for a product, preferring org-specific when available."""
    barcodes = [b for b in (product.barcodes or []) if getattr(b, "is_active", False)]
    if not barcodes:
        return None

    primary = [b for b in barcodes if (b.type or "").upper() == "PRIMARY"]
    candidates = primary or barcodes

    if organization_id is not None:
        org_match = [b for b in candidates if b.organization_id == organization_id]
        if org_match:
            return org_match[0].barcode

    global_match = [b for b in candidates if b.organization_id is None]
    if global_match:
        return global_match[0].barcode

    return candidates[0].barcode if candidates else None


def _resolve_package_variants(product: Product) -> list[dict]:
    """Resolve package variants from extra_data first, then fallback to secondary barcodes."""
    extra_data = product.extra_data if isinstance(product.extra_data, dict) else {}
    stored_variants = extra_data.get("package_variants")
    if isinstance(stored_variants, list):
        normalized: list[dict] = []
        for variant in stored_variants:
            if not isinstance(variant, dict):
                continue
            barcode = str(variant.get("barcode") or "").strip()
            if not barcode:
                continue
            normalized.append(
                {
                    "barcode": barcode,
                    "size": str(variant.get("size") or ""),
                    "price": variant.get("price"),
                    "preferred": bool(variant.get("preferred", False)),
                }
            )
        return normalized

    variants: list[dict] = []
    for barcode_row in (product.barcodes or []):
        if not getattr(barcode_row, "is_active", False):
            continue
        if (barcode_row.type or "").upper() == "PRIMARY":
            continue
        variants.append(
            {
                "barcode": barcode_row.barcode,
                "size": "",
                "price": None,
                "preferred": False,
            }
        )
    return variants


def _can_allow_all_sites_ingredients(db: Session, current_user: User) -> bool:
    """Allow cross-site ingredient view only for privileged roles."""
    if PermissionService.is_super_admin(current_user):
        return True

    privileged_role_names = {"organization_admin", "manager", "super_admin"}
    role_names: set[str] = set()

    if current_user.role and current_user.role.name:
        role_names.add(current_user.role.name.strip().lower())

    for user_org in current_user.user_organizations or []:
        if not user_org.is_active:
            continue

        role_obj = getattr(user_org, "role", None)
        if role_obj and role_obj.name:
            role_names.add(role_obj.name.strip().lower())
            continue

        if user_org.role_id:
            from app.models.role import Role

            role = db.query(Role).filter(Role.id == user_org.role_id).first()
            if role and role.name:
                role_names.add(role.name.strip().lower())

    return any(role_name in privileged_role_names for role_name in role_names)


@router.get("", response_model=list[ProductWithSupplierOut])
def list_ingredients(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    organization_id: UUID | None = Query(None, description="Filter by organization"),
    location_id: str | None = Query(None, description="Filter by specific location"),
    site_id: str | None = Query(None, description="Alias for location_id (selected site)"),
    allow_all_sites: bool = Query(False, description="Allow ingredients from all sites (privileged roles only)"),
    category: str | None = Query(None),
    is_active: bool | None = Query(None),
    is_locked: bool | None = Query(None),
    search: str | None = Query(None, description="Search in name/description"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
):
    """
    List products/ingredients with optional filtering.
    
    Returns products allocated to user's accessible locations.
    Admin users can see products across all org locations.
    Super admins can see all products.
    """
    from app.models.location import Location
    from app.models.user_location_assignment import UserLocationAssignment
    from app.models.supplier import SupplierAccount

    selected_location_id = site_id or location_id
    can_allow_all_sites = _can_allow_all_sites_ingredients(db, current_user)
    allow_all_sites_effective = allow_all_sites and can_allow_all_sites

    allowed_supplier_ids: set[UUID] | None = None
    if selected_location_id and not allow_all_sites_effective:
        require_location_access(db, current_user, selected_location_id)
        allowed_supplier_ids = {
            account.supplier_id
            for account in db.query(SupplierAccount)
            .filter(SupplierAccount.location_id == selected_location_id)
            .filter(SupplierAccount.is_active == True)
            .all()
            if account.supplier_id is not None
        }
    
    # Get user's accessible location IDs
    if PermissionService.is_super_admin(current_user):
        # Super admins can see all products
        accessible_location_ids = None
    else:
        # Get user's organization roles
        user_orgs = {
            uo.organization_id: uo.role_id 
            for uo in current_user.user_organizations 
            if uo.is_active
        }
        
        # Check if user is admin of any org
        from app.models.role import Role
        user_org_roles = {}
        for org_id, role_id in user_orgs.items():
            role = db.query(Role).filter(Role.id == role_id).first()
            user_org_roles[org_id] = role.is_super_admin if role else False
        
        # Build list of accessible locations
        if selected_location_id:
            # Specific location requested - check access
            require_location_access(db, current_user, selected_location_id)
            accessible_location_ids = [selected_location_id]
        else:
            # Get all locations user has access to
            # Direct assignments
            direct_locations = [
                str(ua.location_id) for ua in 
                db.query(UserLocationAssignment.location_id)
                .filter(
                    UserLocationAssignment.user_id == str(current_user.id),
                    UserLocationAssignment.is_active == True
                )
                .all()
            ]
            
            # Org admin locations (all locations in admin orgs)
            admin_org_locations = []
            for org_id, is_admin in user_org_roles.items():
                if is_admin:
                    org_locs = [
                        loc.id for loc in
                        db.query(Location.id).filter(org_id_eq(Location.organization_id, org_id)).all()
                    ]
                    admin_org_locations.extend(org_locs)
            
            accessible_location_ids = list(set(direct_locations + admin_org_locations))
        
        # Include legacy/primary org so products in that org are visible (list + shopping list)
        user_org_ids = list(user_orgs.keys())
        if current_user.organization_id is not None:
            user_org_ids = list(set(user_org_ids) | {current_user.organization_id})
    
    # Build base query - show products allocated to locations OR belonging to org
    if accessible_location_ids is None:
        # Super admin - show all products
        query = db.query(Product)
    elif accessible_location_ids:
        # Regular user - show products allocated to accessible locations
        # OR products belonging to user's organizations
        query = (
            db.query(Product)
            .outerjoin(
                LocationProduct, 
                (Product.id == LocationProduct.product_id) & 
                (LocationProduct.location_id.in_(accessible_location_ids)) &
                (LocationProduct.is_active == True)
            )
            .filter(
                or_(
                    # Product is allocated to one of user's accessible locations
                    LocationProduct.id != None,
                    # OR product belongs to one of user's organizations
                    Product.organization_id.in_(user_org_ids) if user_org_ids else False
                )
            )
            .distinct()
        )
    else:
        # No accessible locations - show org products only
        if user_org_ids:
            query = db.query(Product).filter(Product.organization_id.in_(user_org_ids))
        else:
            return []
    
    # Apply filters
    if category:
        query = query.filter(Product.category.ilike(f"%{category}%"))
    # Keep list and detail behavior aligned: only active by default.
    if is_active is None:
        query = query.filter(Product.is_active == True)
    else:
        query = query.filter(Product.is_active == is_active)
    if is_locked is not None:
        query = query.filter(Product.is_locked == is_locked)
    if search:
        query = query.filter(
            (Product.name.ilike(f"%{search}%")) |
            (Product.description.ilike(f"%{search}%"))
        )
    
    # Organization filter (additional filtering if specified)
    if organization_id:
        require_organization_access(db, current_user, organization_id)
        query = query.filter(Product.organization_id == organization_id)
    
    products = query.offset(skip).limit(limit).all()
    
    # Enrich products with supplier information
    enriched_products = []
    for product in products:
        # Organization-specific pricing/pack data
        org_variant = (
            db.query(ProductOrganization)
            .filter(
                ProductOrganization.product_id == product.id,
                ProductOrganization.organization_id == product.organization_id,
            )
            .first()
        )

        extra_data = product.extra_data if isinstance(product.extra_data, dict) else {}
        preferred_supplier_id_raw = extra_data.get("preferred_supplier_id")
        yield_percent_raw = extra_data.get("yield_percent")
        preferred_supplier_id = None
        preferred_supplier = None

        pack_size_val_raw = (org_variant.pack_size if org_variant and org_variant.pack_size is not None else extra_data.get("pack_size"))
        cost_per_pack_val_raw = (org_variant.cost_per_pack if org_variant and org_variant.cost_per_pack is not None else extra_data.get("cost_per_pack"))
        pack_unit_val = (org_variant.pack_unit if org_variant and org_variant.pack_unit else extra_data.get("pack_unit"))
        preferred_unit_val = (org_variant.preferred_unit if org_variant and org_variant.preferred_unit else extra_data.get("preferred_unit") or product.base_unit)
        unit_equivalency = extra_data.get("unit_equivalency") if isinstance(extra_data.get("unit_equivalency"), dict) else None

        try:
            pack_size_val = float(pack_size_val_raw) if pack_size_val_raw is not None else None
        except Exception:
            pack_size_val = None
        try:
            cost_per_pack_val = float(cost_per_pack_val_raw) if cost_per_pack_val_raw is not None else None
        except Exception:
            cost_per_pack_val = None
        try:
            yield_percent_val = float(yield_percent_raw) if yield_percent_raw is not None else None
        except Exception:
            yield_percent_val = None

        calculated_unit_cost, usable_unit_cost = _compute_cost_fields(
            pack_size=pack_size_val,
            cost_per_pack=cost_per_pack_val,
            pack_unit=pack_unit_val,
            preferred_unit=preferred_unit_val,
            yield_percent=yield_percent_val,
            unit_equivalency=unit_equivalency,
        )

        if preferred_supplier_id_raw:
            try:
                preferred_supplier_id = UUID(str(preferred_supplier_id_raw))
                from app.models.supplier import Supplier
                supplier = (
                    db.query(Supplier)
                    .filter(Supplier.id == preferred_supplier_id)
                    .filter(Supplier.organization_id == product.organization_id)
                    .first()
                )
                if supplier:
                    preferred_supplier = {
                        "id": str(supplier.id),
                        "name": supplier.name,
                        "color": supplier.color,
                        "unit_cost": calculated_unit_cost,
                    }
            except Exception:
                preferred_supplier_id = None

        # Get suppliers for this product
        from app.models.supplier import SupplierProduct, Supplier
        all_supplier_products = (
            db.query(SupplierProduct, Supplier)
            .join(Supplier, SupplierProduct.supplier_id == Supplier.id)
            .filter(SupplierProduct.product_id == product.id)
            .filter(SupplierProduct.is_available == True)
            .all()
        )
        supplier_products = all_supplier_products

        if allowed_supplier_ids is not None:
            supplier_products = [
                (sp, s)
                for sp, s in supplier_products
                if sp.supplier_id in allowed_supplier_ids
            ]

            if preferred_supplier_id and preferred_supplier_id not in allowed_supplier_ids:
                preferred_supplier_id = None
                preferred_supplier = None

            # Do NOT hide allocated ingredients if supplier linkage is not allowed for
            # the selected location. Users should still see and edit ingredients that
            # are in their pool, even when supplier mappings are missing/misaligned.
        
        suppliers = [
            SupplierProductInfo(
                supplier_id=sp.supplier_id,
                supplier_name=s.name,
                supplier_sku=sp.supplier_sku,
                price=sp.price,
                unit=sp.unit,
                quantity=sp.quantity,
                unit_price=sp.unit_price,
                is_available=sp.is_available
            )
            for sp, s in supplier_products
        ]
        
        # Create enriched product
        enriched_product = ProductWithSupplierOut(
            id=product.id,
            name=product.name,
            description=product.description,
            category=product.category,
            sku=product.sku,
            barcode=_resolve_primary_barcode(product, product.organization_id),
            base_unit=product.base_unit,
            is_global=product.is_global,
            is_active=product.is_active,
            is_locked=product.is_locked,
            locked_at=product.locked_at,
            locked_by=product.locked_by,
            locked_reason=product.locked_reason,
            created_at=product.created_at,
            pack_size=pack_size_val_raw,
            cost_per_pack=cost_per_pack_val_raw,
            calculated_unit_cost=calculated_unit_cost,
            usable_unit_cost=usable_unit_cost,
            yield_percent=yield_percent_val,
            pack_unit=pack_unit_val,
            preferred_unit=preferred_unit_val,
            preferred_supplier_id=preferred_supplier_id,
            preferred_supplier=preferred_supplier,
            package_variants=_resolve_package_variants(product),
            suppliers=suppliers
        )
        enriched_products.append(enriched_product)
    
    return enriched_products


@router.get("/locked", response_model=list[ProductListOut])
def list_locked_ingredients(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
):
    """
    List all locked products (admin only).
    """
    require_super_admin(current_user)
    
    products = (
        db.query(Product)
        .filter(Product.is_locked == True)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return products


@router.get("/{product_id}", response_model=ProductDetailOut)
def get_ingredient(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    organization_id: UUID | None = Query(None, description="Include org-specific data"),
    include_inactive: bool = Query(False, description="Include inactive/deleted products (super admin only)"),
):
    """
    Get a single product with optional organization-specific details.
    """
    query = db.query(Product).filter(Product.id == product_id)
    
    # Only include inactive products if explicitly requested and user is super admin
    if not include_inactive:
        query = query.filter(Product.is_active == True)
    elif not PermissionService.is_super_admin(current_user):
        # Non-super admins cannot access inactive products
        query = query.filter(Product.is_active == True)
    
    product = query.first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Check access
    if organization_id:
        require_organization_access(db, current_user, organization_id)
    
    # Build response with flattened pricing/supplier data
    response_data = ProductDetailOut.model_validate(product)

    # Resolve organization context for variant data
    org_context_id = organization_id or product.organization_id
    response_data.barcode = _resolve_primary_barcode(product, org_context_id)
    response_data.package_variants = _resolve_package_variants(product)
    extra_data = product.extra_data if isinstance(product.extra_data, dict) else {}

    org_variant = None
    if org_context_id:
        org_variant = (
            db.query(ProductOrganization)
            .filter(
                ProductOrganization.product_id == product_id,
                ProductOrganization.organization_id == org_context_id,
            )
            .first()
        )
        if org_variant:
            response_data.organization_variant = ProductOrganizationOut.model_validate(org_variant)

    # Flatten pricing/pack fields for UI compatibility
    response_data.pack_size = org_variant.pack_size if org_variant and org_variant.pack_size is not None else extra_data.get("pack_size")
    response_data.cost_per_pack = org_variant.cost_per_pack if org_variant and org_variant.cost_per_pack is not None else extra_data.get("cost_per_pack")
    response_data.pack_unit = org_variant.pack_unit if org_variant and org_variant.pack_unit else extra_data.get("pack_unit")
    response_data.preferred_unit = org_variant.preferred_unit if org_variant and org_variant.preferred_unit else (extra_data.get("preferred_unit") or product.base_unit)
    response_data.yield_percent = extra_data.get("yield_percent")

    try:
        pack_size_val = float(response_data.pack_size) if response_data.pack_size is not None else None
    except Exception:
        pack_size_val = None
    try:
        cost_per_pack_val = float(response_data.cost_per_pack) if response_data.cost_per_pack is not None else None
    except Exception:
        cost_per_pack_val = None
    try:
        yield_percent_val = float(response_data.yield_percent) if response_data.yield_percent is not None else None
    except Exception:
        yield_percent_val = None

    calculated_unit_cost, usable_unit_cost = _compute_cost_fields(
        pack_size=pack_size_val,
        cost_per_pack=cost_per_pack_val,
        pack_unit=response_data.pack_unit,
        preferred_unit=response_data.preferred_unit,
        yield_percent=yield_percent_val,
        unit_equivalency=extra_data.get("unit_equivalency") if isinstance(extra_data.get("unit_equivalency"), dict) else None,
    )
    response_data.calculated_unit_cost = calculated_unit_cost
    response_data.usable_unit_cost = usable_unit_cost

    preferred_supplier_id_raw = extra_data.get("preferred_supplier_id")
    if preferred_supplier_id_raw:
        try:
            preferred_supplier_id = UUID(str(preferred_supplier_id_raw))
            response_data.preferred_supplier_id = preferred_supplier_id

            from app.models.supplier import Supplier
            supplier = (
                db.query(Supplier)
                .filter(Supplier.id == preferred_supplier_id)
                .filter(Supplier.organization_id == product.organization_id)
                .first()
            )
            if supplier:
                response_data.preferred_supplier = {
                    "id": str(supplier.id),
                    "name": supplier.name,
                    "color": supplier.color,
                    "unit_cost": calculated_unit_cost,
                }
        except Exception:
            pass
    
    if organization_id:
        # Get barcodes (org-specific + global)
        barcodes = (
            db.query(ProductBarcode)
            .filter(
                (ProductBarcode.product_id == product_id) &
                (
                    (ProductBarcode.organization_id == organization_id) |
                    (ProductBarcode.organization_id == None)
                )
            )
            .all()
        )
        response_data.barcodes = [ProductBarcodeOut.model_validate(b) for b in barcodes]
        
        # Get unit conversions (org-specific + global)
        conversions = (
            db.query(ProductUnitConversion)
            .filter(
                (ProductUnitConversion.product_id == product_id) &
                (
                    (ProductUnitConversion.organization_id == organization_id) |
                    (ProductUnitConversion.organization_id == None)
                )
            )
            .all()
        )
        response_data.unit_conversions = [ProductUnitConversionOut.model_validate(c) for c in conversions]
    
    # Get recent change history (super admin only)
    if PermissionService.is_super_admin(current_user):
        history = (
            db.query(ProductChangeHistory)
            .filter(ProductChangeHistory.product_id == product_id)
            .order_by(ProductChangeHistory.changed_at.desc())
            .limit(10)
            .all()
        )
        response_data.change_history = [ProductChangeHistoryOut.model_validate(h) for h in history]
    
    return response_data


def _validate_barcode_uniqueness(db: Session, barcodes: list, exclude_product_id: UUID = None):
    """
    Validate that barcodes are unique globally.
    Raises HTTPException if any barcode is already in use.
    """
    for barcode_data in barcodes:
        query = (
            db.query(ProductBarcode, Product)
            .join(Product, ProductBarcode.product_id == Product.id)
            .filter(ProductBarcode.barcode == barcode_data.barcode)
            .filter(ProductBarcode.is_active == True)
        )
        
        if exclude_product_id:
            query = query.filter(ProductBarcode.product_id != exclude_product_id)
        
        existing = query.first()
        
        if existing:
            barcode_obj, product = existing
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Barcode '{barcode_data.barcode}' is already used by product '{product.name}'"
            )


@router.post("", response_model=ProductDetailOut, status_code=status.HTTP_201_CREATED)
def create_ingredient(
    body: ProductCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Create a new product/ingredient.
    
    Automatically creates organization-specific variant and any provided barcodes/conversions.
    Validates that barcodes are unique globally.
    
    If supplier_id is provided, auto-allocates to all locations using that supplier.
    If location_ids is provided, allocates to specific locations.
    """
    import logging
    logger = logging.getLogger(__name__)
    logger.info(f"📝 CREATE INGREDIENT REQUEST: name={body.name}, category={body.category}")
    logger.info(f"📝 preferred_supplier_id={body.preferred_supplier_id}, supplier_id={body.supplier_id}")
    logger.info(f"📝 pack_size={body.pack_size}, pack_unit={body.pack_unit}, cost_per_pack={body.cost_per_pack}")
    logger.info(f"📝 preferred_unit={body.preferred_unit}, base_unit={body.base_unit}")
    logger.info(f"📝 location_ids={body.location_ids}")
    logger.info(f"📝 FULL BODY: {body.model_dump_json()}")
    from app.models.location_product import LocationProduct
    from app.models.supplier import SupplierAccount
    from app.models.supplier import Supplier, SupplierProduct
    from app.models.location import Location
    
    # Resolve organization context from request body or authenticated user.
    # NOTE: keep legacy NIL UUID org values valid in this flow for backward compatibility.
    org_id = body.organization_id

    # Prefer explicit active org memberships over legacy single-org field.
    if org_id is None:
        for user_org in current_user.user_organizations or []:
            if user_org.is_active and user_org.organization_id is not None:
                org_id = user_org.organization_id
                break

    if org_id is None:
        org_id = current_user.organization_id

    # If user context has no org, infer from request-linked entities.
    if org_id is None and body.supplier_id is not None:
        supplier = db.query(Supplier).filter(Supplier.id == body.supplier_id).first()
        if supplier and supplier.organization_id is not None:
            org_id = supplier.organization_id

    if org_id is None and body.preferred_supplier_id is not None:
        supplier = db.query(Supplier).filter(Supplier.id == body.preferred_supplier_id).first()
        if supplier and supplier.organization_id is not None:
            org_id = supplier.organization_id

    if org_id is None and body.location_ids:
        loc = (
            db.query(Location)
            .filter(Location.id.in_([str(loc_id) for loc_id in body.location_ids]))
            .filter(Location.organization_id.isnot(None))
            .first()
        )
        if loc and loc.organization_id is not None:
            org_id = loc.organization_id

    if org_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Organization context is required for ingredient creation (no user org, supplier org, or location org found)",
        )

    # Check organization access
    require_organization_access(db, current_user, org_id)

    # If request includes a barcode that is already in use, add that existing product to the user's
    # locations (and apply their org variant/supplier) instead of returning 409.
    if body.barcodes:
        first_barcode_value = (body.barcodes[0].barcode or "").strip()
        if first_barcode_value:
            existing_barcode_row = (
                db.query(ProductBarcode)
                .filter(ProductBarcode.barcode == first_barcode_value)
                .filter(ProductBarcode.is_active == True)
                .first()
            )
            if existing_barcode_row:
                existing_product = (
                    db.query(Product)
                    .filter(Product.id == existing_barcode_row.product_id)
                    .filter(Product.is_active == True)
                    .first()
                )
                if existing_product:
                    # Determine target locations (same logic as for new product)
                    target_location_ids = set()
                    if body.location_ids:
                        target_location_ids.update(str(loc_id) for loc_id in body.location_ids)
                    elif body.supplier_id:
                        supplier_accounts = (
                            db.query(SupplierAccount)
                            .filter(SupplierAccount.supplier_id == body.supplier_id)
                            .filter(SupplierAccount.is_active == True)
                            .all()
                        )
                        target_location_ids.update(str(acc.location_id) for acc in supplier_accounts)
                    elif body.preferred_supplier_id:
                        supplier_accounts = (
                            db.query(SupplierAccount)
                            .filter(SupplierAccount.supplier_id == body.preferred_supplier_id)
                            .filter(SupplierAccount.is_active == True)
                            .all()
                        )
                        target_location_ids.update(str(acc.location_id) for acc in supplier_accounts)
                    if not target_location_ids:
                        user_orgs = [uo for uo in current_user.user_organizations if uo.is_active]
                        if user_orgs:
                            for user_org in user_orgs:
                                org_locations = (
                                    db.query(Location)
                                    .filter(org_id_eq(Location.organization_id, user_org.organization_id))
                                    .filter(Location.is_active == True)
                                    .all()
                                )
                                target_location_ids.update(str(loc.id) for loc in org_locations)
                        direct_locations = (
                            db.query(UserLocationAssignment.location_id)
                            .filter(UserLocationAssignment.user_id == str(current_user.id))
                            .filter(UserLocationAssignment.is_active == True)
                            .all()
                        )
                        target_location_ids.update(str(loc[0]) for loc in direct_locations)

                    # Allocate existing product to target locations
                    for location_id in target_location_ids:
                        existing_lp = (
                            db.query(LocationProduct)
                            .filter(
                                LocationProduct.location_id == location_id,
                                LocationProduct.product_id == existing_product.id,
                            )
                            .first()
                        )
                        if existing_lp:
                            if not existing_lp.is_active:
                                existing_lp.is_active = True
                        else:
                            location = db.query(Location).filter(Location.id == location_id).first()
                            loc_org_id = location.organization_id if location and location.organization_id else org_id
                            db.add(
                                LocationProduct(
                                    id=uuid4(),
                                    location_id=location_id,
                                    product_id=existing_product.id,
                                    organization_id=loc_org_id,
                                    added_by=current_user.id,
                                    is_active=True,
                                )
                            )

                    # Create or update org variant for this organization
                    org_variant = (
                        db.query(ProductOrganization)
                        .filter(
                            ProductOrganization.product_id == existing_product.id,
                            ProductOrganization.organization_id == org_id,
                        )
                        .first()
                    )
                    if not org_variant:
                        org_variant = ProductOrganization(
                            id=uuid4(),
                            product_id=existing_product.id,
                            organization_id=org_id,
                            sku=body.sku,
                            preferred_unit=body.preferred_unit,
                            cost_per_pack=body.cost_per_pack,
                            pack_unit=body.pack_unit,
                            pack_size=body.pack_size,
                        )
                        db.add(org_variant)
                    else:
                        org_variant.sku = body.sku if body.sku is not None else org_variant.sku
                        org_variant.preferred_unit = body.preferred_unit if body.preferred_unit is not None else org_variant.preferred_unit
                        org_variant.cost_per_pack = body.cost_per_pack if body.cost_per_pack is not None else org_variant.cost_per_pack
                        org_variant.pack_unit = body.pack_unit if body.pack_unit is not None else org_variant.pack_unit
                        org_variant.pack_size = body.pack_size if body.pack_size is not None else org_variant.pack_size

                    # Update product extra_data only when product is org-agnostic or same org
                    if existing_product.organization_id is None or existing_product.organization_id == org_id:
                        extra_data = existing_product.extra_data if isinstance(existing_product.extra_data, dict) else {}
                        extra_data = dict(extra_data)
                        if body.preferred_supplier_id is not None:
                            extra_data["preferred_supplier_id"] = str(body.preferred_supplier_id)
                        if body.preferred_unit is not None:
                            extra_data["preferred_unit"] = body.preferred_unit
                        if body.pack_unit is not None:
                            extra_data["pack_unit"] = body.pack_unit
                        if body.pack_size is not None:
                            extra_data["pack_size"] = float(body.pack_size)
                        if body.cost_per_pack is not None:
                            extra_data["cost_per_pack"] = float(body.cost_per_pack)
                        if body.yield_percent is not None:
                            extra_data["yield_percent"] = float(body.yield_percent)
                        if body.package_variants is not None:
                            extra_data["package_variants"] = body.package_variants
                        existing_product.extra_data = extra_data

                    # Link preferred supplier if provided and not already linked
                    link_supplier_id = body.supplier_id or body.preferred_supplier_id
                    if link_supplier_id:
                        existing_link = (
                            db.query(SupplierProduct)
                            .filter(
                                SupplierProduct.product_id == existing_product.id,
                                SupplierProduct.supplier_id == link_supplier_id,
                            )
                            .first()
                        )
                        if not existing_link:
                            pack_qty = int(body.pack_size) if body.pack_size and body.pack_size > 0 else 1
                            price_val = float(body.cost_per_pack) if body.cost_per_pack is not None else 0.0
                            unit_price_val = (price_val / pack_qty) if pack_qty > 0 else price_val
                            db.add(
                                SupplierProduct(
                                    id=uuid4(),
                                    supplier_id=link_supplier_id,
                                    product_id=existing_product.id,
                                    supplier_sku=body.sku,
                                    price=price_val,
                                    unit=body.pack_unit or body.base_unit or existing_product.base_unit,
                                    quantity=pack_qty,
                                    unit_price=unit_price_val,
                                    is_available=True,
                                )
                            )

                    db.commit()
                    db.refresh(existing_product)

                    # Build response same as for new product
                    response_data = ProductDetailOut.model_validate(existing_product)
                    org_variant_loaded = (
                        db.query(ProductOrganization)
                        .filter(
                            ProductOrganization.product_id == existing_product.id,
                            ProductOrganization.organization_id == org_id,
                        )
                        .first()
                    )
                    extra_data = existing_product.extra_data if isinstance(existing_product.extra_data, dict) else {}
                    response_data.barcode = _resolve_primary_barcode(existing_product, org_id)
                    response_data.pack_size = org_variant_loaded.pack_size if org_variant_loaded and org_variant_loaded.pack_size is not None else extra_data.get("pack_size")
                    response_data.cost_per_pack = org_variant_loaded.cost_per_pack if org_variant_loaded and org_variant_loaded.cost_per_pack is not None else extra_data.get("cost_per_pack")
                    response_data.pack_unit = org_variant_loaded.pack_unit if org_variant_loaded and org_variant_loaded.pack_unit else extra_data.get("pack_unit")
                    response_data.preferred_unit = org_variant_loaded.preferred_unit if org_variant_loaded and org_variant_loaded.preferred_unit else (extra_data.get("preferred_unit") or existing_product.base_unit)
                    response_data.yield_percent = extra_data.get("yield_percent")
                    try:
                        pack_size_val = float(response_data.pack_size) if response_data.pack_size is not None else None
                    except Exception:
                        pack_size_val = None
                    try:
                        cost_per_pack_val = float(response_data.cost_per_pack) if response_data.cost_per_pack is not None else None
                    except Exception:
                        cost_per_pack_val = None
                    try:
                        yield_percent_val = float(response_data.yield_percent) if response_data.yield_percent is not None else None
                    except Exception:
                        yield_percent_val = None
                    calculated_unit_cost, usable_unit_cost = _compute_cost_fields(
                        pack_size=pack_size_val,
                        cost_per_pack=cost_per_pack_val,
                        pack_unit=response_data.pack_unit,
                        preferred_unit=response_data.preferred_unit,
                        yield_percent=yield_percent_val,
                        unit_equivalency=extra_data.get("unit_equivalency") if isinstance(extra_data.get("unit_equivalency"), dict) else None,
                    )
                    response_data.calculated_unit_cost = calculated_unit_cost
                    response_data.usable_unit_cost = usable_unit_cost
                    preferred_supplier_id_raw = extra_data.get("preferred_supplier_id")
                    if preferred_supplier_id_raw:
                        try:
                            preferred_supplier_id = UUID(str(preferred_supplier_id_raw))
                            response_data.preferred_supplier_id = preferred_supplier_id
                            supplier = db.query(Supplier).filter(Supplier.id == preferred_supplier_id).first()
                            if supplier:
                                response_data.preferred_supplier = {
                                    "id": str(supplier.id),
                                    "name": supplier.name,
                                    "color": supplier.color,
                                    "unit_cost": calculated_unit_cost,
                                }
                        except Exception:
                            pass
                    return response_data

    # Ingredient pool: one listing per ingredient. If a product with the same name
    # (case-insensitive) already exists in this org, reuse it and add barcodes/allocations.
    name_normalized = (body.name or "").strip().lower()
    if name_normalized:
        existing_name_query = (
            db.query(Product)
            .filter(Product.is_active == True)
            .filter(func.lower(Product.name) == name_normalized)
        )
        if org_id is not None:
            existing_name_query = existing_name_query.filter(Product.organization_id == org_id)
        else:
            existing_name_query = existing_name_query.filter(Product.organization_id.is_(None))
        existing_product_by_name = existing_name_query.first()
        if existing_product_by_name:
            if body.barcodes:
                _validate_barcode_uniqueness(db, body.barcodes, exclude_product_id=existing_product_by_name.id)
            target_location_ids = set()
            if body.location_ids:
                target_location_ids.update(str(loc_id) for loc_id in body.location_ids)
            elif body.supplier_id:
                supplier_accounts = (
                    db.query(SupplierAccount)
                    .filter(SupplierAccount.supplier_id == body.supplier_id)
                    .filter(SupplierAccount.is_active == True)
                    .all()
                )
                target_location_ids.update(str(acc.location_id) for acc in supplier_accounts)
            elif body.preferred_supplier_id:
                supplier_accounts = (
                    db.query(SupplierAccount)
                    .filter(SupplierAccount.supplier_id == body.preferred_supplier_id)
                    .filter(SupplierAccount.is_active == True)
                    .all()
                )
                target_location_ids.update(str(acc.location_id) for acc in supplier_accounts)
            if not target_location_ids:
                user_orgs = [uo for uo in current_user.user_organizations if uo.is_active]
                if user_orgs:
                    for user_org in user_orgs:
                        org_locations = (
                            db.query(Location)
                            .filter(org_id_eq(Location.organization_id, user_org.organization_id))
                            .filter(Location.is_active == True)
                            .all()
                        )
                        target_location_ids.update(str(loc.id) for loc in org_locations)
                direct_locations = (
                    db.query(UserLocationAssignment.location_id)
                    .filter(UserLocationAssignment.user_id == str(current_user.id))
                    .filter(UserLocationAssignment.is_active == True)
                    .all()
                )
                target_location_ids.update(str(loc[0]) for loc in direct_locations)
            for location_id in target_location_ids:
                existing_lp = (
                    db.query(LocationProduct)
                    .filter(
                        LocationProduct.location_id == location_id,
                        LocationProduct.product_id == existing_product_by_name.id,
                    )
                    .first()
                )
                if existing_lp:
                    if not existing_lp.is_active:
                        existing_lp.is_active = True
                else:
                    location = db.query(Location).filter(Location.id == location_id).first()
                    loc_org_id = location.organization_id if location and location.organization_id else org_id
                    db.add(
                        LocationProduct(
                            id=uuid4(),
                            location_id=location_id,
                            product_id=existing_product_by_name.id,
                            organization_id=loc_org_id,
                            added_by=current_user.id,
                            is_active=True,
                        )
                    )
            org_variant = (
                db.query(ProductOrganization)
                .filter(
                    ProductOrganization.product_id == existing_product_by_name.id,
                    ProductOrganization.organization_id == org_id,
                )
                .first()
            )
            if not org_variant:
                org_variant = ProductOrganization(
                    id=uuid4(),
                    product_id=existing_product_by_name.id,
                    organization_id=org_id,
                    sku=body.sku,
                    preferred_unit=body.preferred_unit,
                    cost_per_pack=body.cost_per_pack,
                    pack_unit=body.pack_unit,
                    pack_size=body.pack_size,
                )
                db.add(org_variant)
            else:
                org_variant.sku = body.sku if body.sku is not None else org_variant.sku
                org_variant.preferred_unit = body.preferred_unit or org_variant.preferred_unit
                org_variant.cost_per_pack = body.cost_per_pack if body.cost_per_pack is not None else org_variant.cost_per_pack
                org_variant.pack_unit = body.pack_unit or org_variant.pack_unit
                org_variant.pack_size = body.pack_size if body.pack_size is not None else org_variant.pack_size
            if existing_product_by_name.organization_id is None or existing_product_by_name.organization_id == org_id:
                extra_data = existing_product_by_name.extra_data if isinstance(existing_product_by_name.extra_data, dict) else {}
                extra_data = dict(extra_data)
                if body.preferred_supplier_id is not None:
                    extra_data["preferred_supplier_id"] = str(body.preferred_supplier_id)
                if body.preferred_unit is not None:
                    extra_data["preferred_unit"] = body.preferred_unit
                if body.pack_unit is not None:
                    extra_data["pack_unit"] = body.pack_unit
                if body.pack_size is not None:
                    extra_data["pack_size"] = float(body.pack_size)
                if body.cost_per_pack is not None:
                    extra_data["cost_per_pack"] = float(body.cost_per_pack)
                if body.yield_percent is not None:
                    extra_data["yield_percent"] = float(body.yield_percent)
                if body.package_variants is not None:
                    extra_data["package_variants"] = body.package_variants
                existing_product_by_name.extra_data = extra_data
            link_supplier_id = body.supplier_id or body.preferred_supplier_id
            if link_supplier_id:
                existing_link = (
                    db.query(SupplierProduct)
                    .filter(
                        SupplierProduct.product_id == existing_product_by_name.id,
                        SupplierProduct.supplier_id == link_supplier_id,
                    )
                    .first()
                )
                if not existing_link:
                    pack_qty = int(body.pack_size) if body.pack_size and body.pack_size > 0 else 1
                    price_val = float(body.cost_per_pack) if body.cost_per_pack is not None else 0.0
                    unit_price_val = (price_val / pack_qty) if pack_qty > 0 else price_val
                    db.add(
                        SupplierProduct(
                            id=uuid4(),
                            supplier_id=link_supplier_id,
                            product_id=existing_product_by_name.id,
                            supplier_sku=body.sku,
                            price=price_val,
                            unit=body.pack_unit or body.base_unit or existing_product_by_name.base_unit,
                            quantity=pack_qty,
                            unit_price=unit_price_val,
                            is_available=True,
                        )
                    )
            for barcode_data in body.barcodes or []:
                barcode = ProductBarcode(
                    id=uuid4(),
                    product_id=existing_product_by_name.id,
                    organization_id=barcode_data.organization_id or org_id,
                    barcode=barcode_data.barcode,
                    format=barcode_data.format,
                    type=barcode_data.type,
                )
                db.add(barcode)
            db.commit()
            db.refresh(existing_product_by_name)
            response_data = ProductDetailOut.model_validate(existing_product_by_name)
            org_variant_loaded = (
                db.query(ProductOrganization)
                .filter(
                    ProductOrganization.product_id == existing_product_by_name.id,
                    ProductOrganization.organization_id == org_id,
                )
                .first()
            )
            extra_data = existing_product_by_name.extra_data if isinstance(existing_product_by_name.extra_data, dict) else {}
            response_data.barcode = _resolve_primary_barcode(existing_product_by_name, org_id)
            response_data.pack_size = org_variant_loaded.pack_size if org_variant_loaded and org_variant_loaded.pack_size is not None else extra_data.get("pack_size")
            response_data.cost_per_pack = org_variant_loaded.cost_per_pack if org_variant_loaded and org_variant_loaded.cost_per_pack is not None else extra_data.get("cost_per_pack")
            response_data.pack_unit = org_variant_loaded.pack_unit if org_variant_loaded and org_variant_loaded.pack_unit else extra_data.get("pack_unit")
            response_data.preferred_unit = org_variant_loaded.preferred_unit if org_variant_loaded and org_variant_loaded.preferred_unit else (extra_data.get("preferred_unit") or existing_product_by_name.base_unit)
            response_data.yield_percent = extra_data.get("yield_percent")
            try:
                pack_size_val = float(response_data.pack_size) if response_data.pack_size is not None else None
            except Exception:
                pack_size_val = None
            try:
                cost_per_pack_val = float(response_data.cost_per_pack) if response_data.cost_per_pack is not None else None
            except Exception:
                cost_per_pack_val = None
            try:
                yield_percent_val = float(response_data.yield_percent) if response_data.yield_percent is not None else None
            except Exception:
                yield_percent_val = None
            calculated_unit_cost, usable_unit_cost = _compute_cost_fields(
                pack_size=pack_size_val,
                cost_per_pack=cost_per_pack_val,
                pack_unit=response_data.pack_unit,
                preferred_unit=response_data.preferred_unit,
                yield_percent=yield_percent_val,
                unit_equivalency=extra_data.get("unit_equivalency") if isinstance(extra_data.get("unit_equivalency"), dict) else None,
            )
            response_data.calculated_unit_cost = calculated_unit_cost
            response_data.usable_unit_cost = usable_unit_cost
            preferred_supplier_id_raw = extra_data.get("preferred_supplier_id")
            if preferred_supplier_id_raw:
                try:
                    preferred_supplier_id = UUID(str(preferred_supplier_id_raw))
                    response_data.preferred_supplier_id = preferred_supplier_id
                    supplier = db.query(Supplier).filter(Supplier.id == preferred_supplier_id).first()
                    if supplier:
                        response_data.preferred_supplier = {
                            "id": str(supplier.id),
                            "name": supplier.name,
                            "color": supplier.color,
                            "unit_cost": calculated_unit_cost,
                        }
                except Exception:
                    pass
            return response_data

    # Validate barcode uniqueness
    if body.barcodes:
        _validate_barcode_uniqueness(db, body.barcodes)

    # Determine target locations for allocation
    target_location_ids = set()
    
    if body.location_ids:
        # Use explicitly provided location IDs
        target_location_ids.update(str(loc_id) for loc_id in body.location_ids)
    elif body.supplier_id:
        # Auto-allocate to all locations that use this supplier
        supplier_accounts = (
            db.query(SupplierAccount)
            .filter(SupplierAccount.supplier_id == body.supplier_id)
            .filter(SupplierAccount.is_active == True)
            .all()
        )
        target_location_ids.update(str(acc.location_id) for acc in supplier_accounts)
    elif body.preferred_supplier_id:
        # Auto-allocate to all locations that use the preferred supplier
        supplier_accounts = (
            db.query(SupplierAccount)
            .filter(SupplierAccount.supplier_id == body.preferred_supplier_id)
            .filter(SupplierAccount.is_active == True)
            .all()
        )
        target_location_ids.update(str(acc.location_id) for acc in supplier_accounts)
    
    # If no specific locations allocated yet, auto-allocate to user's accessible locations
    if not target_location_ids:
        # Get user's accessible locations from their organization
        user_orgs = [uo for uo in current_user.user_organizations if uo.is_active]
        if user_orgs:
            # Get all locations from user's active organizations
            for user_org in user_orgs:
                org_locations = (
                    db.query(Location)
                    .filter(org_id_eq(Location.organization_id, user_org.organization_id))
                    .filter(Location.is_active == True)
                    .all()
                )
                target_location_ids.update(str(loc.id) for loc in org_locations)
        
        # Also include direct location assignments
        direct_locations = (
            db.query(UserLocationAssignment.location_id)
            .filter(UserLocationAssignment.user_id == str(current_user.id))
            .filter(UserLocationAssignment.is_active == True)
            .all()
        )
        target_location_ids.update(str(loc[0]) for loc in direct_locations)
    
    # Create the base product
    product = Product(
        id=uuid4(),
        name=body.name,
        description=body.description,
        category=body.category,
        base_unit=body.base_unit,
        unit=body.base_unit,
        sku=body.sku,
        extra_data={
            **({"preferred_supplier_id": str(body.preferred_supplier_id)} if body.preferred_supplier_id else {}),
            **({"preferred_unit": body.preferred_unit} if body.preferred_unit else {}),
            **({"pack_unit": body.pack_unit} if body.pack_unit else {}),
            **({"pack_size": float(body.pack_size)} if body.pack_size is not None else {}),
            **({"cost_per_pack": float(body.cost_per_pack)} if body.cost_per_pack is not None else {}),
            **({"yield_percent": float(body.yield_percent)} if body.yield_percent is not None else {}),
            **({"package_variants": body.package_variants} if body.package_variants else {}),
        } or None,
        organization_id=org_id,
        created_by=current_user.id,
        is_locked=False,  # New products are not locked
    )
    db.add(product)
    db.flush()  # Get product.id

    # Create supplier-product link when supplier is provided so the ingredient
    # remains visible in location-scoped ingredient lists that filter by supplier.
    link_supplier_id = body.supplier_id or body.preferred_supplier_id
    if link_supplier_id:
        pack_qty = int(body.pack_size) if body.pack_size and body.pack_size > 0 else 1
        price_val = float(body.cost_per_pack) if body.cost_per_pack is not None else 0.0
        unit_price_val = (price_val / pack_qty) if pack_qty > 0 else price_val
        supplier_product = SupplierProduct(
            id=uuid4(),
            supplier_id=link_supplier_id,
            product_id=product.id,
            supplier_sku=body.sku,
            price=price_val,
            unit=body.pack_unit or body.base_unit,
            quantity=pack_qty,
            unit_price=unit_price_val,
            is_available=True,
        )
        db.add(supplier_product)
    
    # Create organization-specific variant
    org_variant = ProductOrganization(
        id=uuid4(),
        product_id=product.id,
        organization_id=org_id,
        sku=body.sku,
        preferred_unit=body.preferred_unit,
        cost_per_pack=body.cost_per_pack,
        pack_unit=body.pack_unit,
        pack_size=body.pack_size,
    )
    db.add(org_variant)
    
    # Create barcodes
    for barcode_data in body.barcodes:
        barcode = ProductBarcode(
            id=uuid4(),
            product_id=product.id,
            organization_id=barcode_data.organization_id or org_id,
            barcode=barcode_data.barcode,
            format=barcode_data.format,
            type=barcode_data.type,
        )
        db.add(barcode)
    
    # Create unit conversions
    for conv_data in body.unit_conversions:
        conversion = ProductUnitConversion(
            id=uuid4(),
            product_id=product.id,
            organization_id=conv_data.organization_id or org_id,
            from_unit=conv_data.from_unit,
            to_unit=conv_data.to_unit,
            factor=conv_data.factor,
        )
        db.add(conversion)
    
    # Allocate product to target locations
    for location_id in target_location_ids:
        location_product = LocationProduct(
            id=uuid4(),
            location_id=location_id,
            product_id=product.id,
            organization_id=org_id,
            added_by=current_user.id,
            is_active=True,
        )
        db.add(location_product)
    
    db.commit()
    db.refresh(product)
    
    # Skip logging for now - it causes transaction issues
    # The product is already created and committed at this point
    
    # Build enriched response like get_ingredient does
    response_data = ProductDetailOut.model_validate(product)
    
    # Get organization variant
    org_variant = (
        db.query(ProductOrganization)
        .filter(
            ProductOrganization.product_id == product.id,
            ProductOrganization.organization_id == org_id,
        )
        .first()
    )
    
    # Flatten pricing/pack fields for UI compatibility
    extra_data = product.extra_data if isinstance(product.extra_data, dict) else {}
    response_data.pack_size = org_variant.pack_size if org_variant and org_variant.pack_size is not None else extra_data.get("pack_size")
    response_data.cost_per_pack = org_variant.cost_per_pack if org_variant and org_variant.cost_per_pack is not None else extra_data.get("cost_per_pack")
    response_data.pack_unit = org_variant.pack_unit if org_variant and org_variant.pack_unit else extra_data.get("pack_unit")
    response_data.preferred_unit = org_variant.preferred_unit if org_variant and org_variant.preferred_unit else (extra_data.get("preferred_unit") or product.base_unit)
    response_data.yield_percent = extra_data.get("yield_percent")
    
    # Calculate cost fields
    try:
        pack_size_val = float(response_data.pack_size) if response_data.pack_size is not None else None
    except Exception:
        pack_size_val = None
    try:
        cost_per_pack_val = float(response_data.cost_per_pack) if response_data.cost_per_pack is not None else None
    except Exception:
        cost_per_pack_val = None
    try:
        yield_percent_val = float(response_data.yield_percent) if response_data.yield_percent is not None else None
    except Exception:
        yield_percent_val = None
    
    calculated_unit_cost, usable_unit_cost = _compute_cost_fields(
        pack_size=pack_size_val,
        cost_per_pack=cost_per_pack_val,
        pack_unit=response_data.pack_unit,
        preferred_unit=response_data.preferred_unit,
        yield_percent=yield_percent_val,
        unit_equivalency=extra_data.get("unit_equivalency") if isinstance(extra_data.get("unit_equivalency"), dict) else None,
    )
    response_data.calculated_unit_cost = calculated_unit_cost
    response_data.usable_unit_cost = usable_unit_cost
    
    # Set preferred supplier
    preferred_supplier_id_raw = extra_data.get("preferred_supplier_id")
    if preferred_supplier_id_raw:
        try:
            preferred_supplier_id = UUID(str(preferred_supplier_id_raw))
            response_data.preferred_supplier_id = preferred_supplier_id
            
            supplier = db.query(Supplier).filter(Supplier.id == preferred_supplier_id).first()
            if supplier:
                response_data.preferred_supplier = {
                    "id": str(supplier.id),
                    "name": supplier.name,
                    "color": supplier.color,
                    "unit_cost": calculated_unit_cost,
                }
        except Exception:
            pass
    
    return response_data


@router.put("/{product_id}", response_model=ProductDetailOut)
def update_ingredient_put(
    product_id: UUID,
    body: ProductUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Full update of a product (PUT)"""
    return _update_ingredient_impl(product_id, body, request, db, current_user)


@router.patch("/{product_id}", response_model=ProductDetailOut)
def update_ingredient_patch(
    product_id: UUID,
    body: ProductUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Partial update of a product (PATCH)"""
    return _update_ingredient_impl(product_id, body, request, db, current_user)


def _update_ingredient_impl(
    product_id: UUID,
    body: ProductUpdate,
    request: Request,
    db: Session,
    current_user: User,
) -> Product:
    """Internal implementation for product updates with locking checks"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Check edit permissions
    can_edit, reason = PermissionService.can_edit_product(db, product, current_user)
    if not can_edit:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Cannot edit product: {reason}"
        )
    
    # Check if edit reason is required
    if PermissionService.require_edit_reason(product, current_user) and not body.edit_reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Edit reason is required for locked products"
        )
    
    # Track changes for audit log
    changes = []
    
    # Update base product fields
    if body.name is not None and body.name != product.name:
        changes.append(("name", product.name, body.name))
        product.name = body.name
    
    if body.description is not None and body.description != product.description:
        changes.append(("description", product.description, body.description))
        product.description = body.description
    
    if body.category is not None and body.category != product.category:
        changes.append(("category", product.category, body.category))
        product.category = body.category
    
    if body.base_unit is not None and body.base_unit != product.base_unit:
        changes.append(("base_unit", product.base_unit, body.base_unit))
        product.base_unit = body.base_unit
    
    if body.sku is not None and body.sku != product.sku:
        changes.append(("sku", product.sku, body.sku))
        product.sku = body.sku

    # Update organization-specific variant and mirrored extra_data fields
    org_variant = (
        db.query(ProductOrganization)
        .filter(
            ProductOrganization.product_id == product.id,
            ProductOrganization.organization_id == product.organization_id,
        )
        .first()
    )
    if not org_variant:
        org_variant = ProductOrganization(
            product_id=product.id,
            organization_id=product.organization_id,
            sku=product.sku,
            preferred_unit=None,
            cost_per_pack=None,
            pack_unit=None,
            pack_size=None,
        )
        db.add(org_variant)

    extra_data = product.extra_data if isinstance(product.extra_data, dict) else {}
    extra_data = dict(extra_data)

    if body.barcode is not None:
        normalized_barcode = body.barcode.strip()
        old_barcode = _resolve_primary_barcode(product, product.organization_id)

        if normalized_barcode:
            # Enforce global uniqueness, excluding current product
            existing_conflict = (
                db.query(ProductBarcode)
                .filter(ProductBarcode.barcode == normalized_barcode)
                .filter(ProductBarcode.is_active == True)
                .filter(ProductBarcode.product_id != product.id)
                .first()
            )
            if existing_conflict:
                conflict_product = db.query(Product).filter(Product.id == existing_conflict.product_id).first()
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Barcode '{normalized_barcode}' is already used by product '{conflict_product.name if conflict_product else 'Unknown'}'",
                )

            target_barcode = (
                db.query(ProductBarcode)
                .filter(ProductBarcode.product_id == product.id)
                .filter(ProductBarcode.type == "PRIMARY")
                .filter(ProductBarcode.organization_id == product.organization_id)
                .filter(ProductBarcode.is_active == True)
                .first()
            )
            if not target_barcode:
                target_barcode = (
                    db.query(ProductBarcode)
                    .filter(ProductBarcode.product_id == product.id)
                    .filter(ProductBarcode.type == "PRIMARY")
                    .filter(ProductBarcode.organization_id == None)
                    .filter(ProductBarcode.is_active == True)
                    .first()
                )

            if target_barcode:
                target_barcode.barcode = normalized_barcode
                target_barcode.format = target_barcode.format or "CODE_128"
                target_barcode.type = target_barcode.type or "PRIMARY"
                target_barcode.is_active = True
            else:
                db.add(ProductBarcode(
                    id=uuid4(),
                    product_id=product.id,
                    organization_id=product.organization_id,
                    barcode=normalized_barcode,
                    format="CODE_128",
                    type="PRIMARY",
                    is_active=True,
                ))

            if old_barcode != normalized_barcode:
                changes.append(("barcode", old_barcode, normalized_barcode))

    if body.barcodes is not None:
        _validate_barcode_uniqueness(db, body.barcodes, exclude_product_id=product.id)

        incoming_keys = {
            (barcode_data.barcode.strip(), barcode_data.type, barcode_data.organization_id)
            for barcode_data in body.barcodes
            if barcode_data.barcode and barcode_data.barcode.strip()
        }

        # Soft-disable removed barcodes for this product
        for existing in product.barcodes or []:
            key = (existing.barcode, existing.type, existing.organization_id)
            if key not in incoming_keys:
                existing.is_active = False

        for barcode_data in body.barcodes:
            normalized_value = barcode_data.barcode.strip()
            if not normalized_value:
                continue

            existing = (
                db.query(ProductBarcode)
                .filter(ProductBarcode.product_id == product.id)
                .filter(ProductBarcode.barcode == normalized_value)
                .filter(ProductBarcode.type == barcode_data.type)
                .filter(ProductBarcode.organization_id == barcode_data.organization_id)
                .first()
            )

            if existing:
                existing.format = barcode_data.format
                existing.is_active = True
            else:
                db.add(
                    ProductBarcode(
                        id=uuid4(),
                        product_id=product.id,
                        organization_id=barcode_data.organization_id,
                        barcode=normalized_value,
                        format=barcode_data.format,
                        type=barcode_data.type,
                        is_active=True,
                    )
                )

    if body.package_variants is not None:
        normalized_variants = []
        for variant in body.package_variants:
            if not isinstance(variant, dict):
                continue
            barcode = str(variant.get("barcode") or "").strip()
            if not barcode:
                continue
            normalized_variants.append(
                {
                    "barcode": barcode,
                    "size": str(variant.get("size") or ""),
                    "price": variant.get("price"),
                    "preferred": bool(variant.get("preferred", False)),
                }
            )
        extra_data["package_variants"] = normalized_variants
    
    if body.is_active is not None and body.is_active != product.is_active:
        changes.append(("is_active", str(product.is_active), str(body.is_active)))
        product.is_active = body.is_active
    if body.preferred_unit is not None:
        changes.append(("preferred_unit", str(org_variant.preferred_unit) if org_variant.preferred_unit is not None else None, body.preferred_unit))
        org_variant.preferred_unit = body.preferred_unit
        extra_data["preferred_unit"] = body.preferred_unit

    if body.pack_unit is not None:
        changes.append(("pack_unit", str(org_variant.pack_unit) if org_variant.pack_unit is not None else None, body.pack_unit))
        org_variant.pack_unit = body.pack_unit
        extra_data["pack_unit"] = body.pack_unit

    if body.pack_size is not None:
        changes.append(("pack_size", str(org_variant.pack_size) if org_variant.pack_size is not None else None, str(body.pack_size)))
        org_variant.pack_size = body.pack_size
        extra_data["pack_size"] = float(body.pack_size)

    if body.cost_per_pack is not None:
        changes.append(("cost_per_pack", str(org_variant.cost_per_pack) if org_variant.cost_per_pack is not None else None, str(body.cost_per_pack)))
        org_variant.cost_per_pack = body.cost_per_pack
        extra_data["cost_per_pack"] = float(body.cost_per_pack)

    if body.preferred_supplier_id is not None:
        changes.append(("preferred_supplier_id", str(extra_data.get("preferred_supplier_id")) if extra_data.get("preferred_supplier_id") is not None else None, str(body.preferred_supplier_id)))
        extra_data["preferred_supplier_id"] = str(body.preferred_supplier_id)

    if body.yield_percent is not None:
        changes.append(("yield_percent", str(extra_data.get("yield_percent")) if extra_data.get("yield_percent") is not None else None, str(body.yield_percent)))
        extra_data["yield_percent"] = float(body.yield_percent)

    if extra_data:
        product.extra_data = extra_data
    
    # Log all changes
    for field, old_val, new_val in changes:
        PermissionService.log_product_change(
            db=db,
            product_id=product.id,
            user_id=current_user.id,
            field_changed=field,
            old_value=str(old_val) if old_val is not None else None,
            new_value=str(new_val) if new_val is not None else None,
            reason=body.edit_reason,
            ip_address=request.client.host if request.client else None,
        )
    
    db.commit()
    db.refresh(product)
    return product


@router.post("/{product_id}/unlock", response_model=dict)
def unlock_ingredient(
    product_id: UUID,
    body: ProductUnlockRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Unlock a locked product (super admin only).
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    PermissionService.unlock_product(db, product, current_user, body.reason)
    
    return {
        "message": "Product unlocked successfully",
        "product_id": str(product_id),
        "unlocked_by": str(current_user.id),
        "reason": body.reason,
    }


@router.post("/{product_id}/lock", response_model=dict)
def lock_ingredient(
    product_id: UUID,
    body: ProductLockRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lock a product (admin or auto-lock).
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    PermissionService.lock_product(db, product, current_user, body.reason)
    
    return {
        "message": "Product locked successfully",
        "product_id": str(product_id),
        "locked_by": str(current_user.id),
        "reason": body.reason,
    }


@router.get("/{product_id}/history", response_model=list[ProductChangeHistoryOut])
def get_ingredient_history(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
):
    """
    Get change history for a product (super admin only).
    """
    require_super_admin(current_user)
    
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    history = (
        db.query(ProductChangeHistory)
        .filter(ProductChangeHistory.product_id == product_id)
        .order_by(ProductChangeHistory.changed_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    
    return history


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ingredient(
    product_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Delete a product (soft delete by setting is_active=False).
    
    Only super admins can delete products. Others must deactivate.
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Only super admins can hard delete or delete locked products
    if product.is_locked and not PermissionService.is_super_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete locked product. Contact super admin."
        )
    
    # Soft delete
    product.is_active = False
    
    PermissionService.log_product_change(
        db=db,
        product_id=product.id,
        user_id=current_user.id,
        field_changed="DELETE",
        old_value="active",
        new_value="inactive",
        reason="Product deactivated",
        ip_address=request.client.host if request.client else None,
    )
    
    db.commit()
    return None


# =============================================================================
# INGREDIENT POOL & LOCATION ALLOCATION ENDPOINTS
# =============================================================================

@router.get("/pool/lookup")
def lookup_by_barcode(
    barcode: str = Query(..., description="Barcode to lookup"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lookup a product by barcode. Returns product details if found.
    
    If barcode exists, user can allocate to their location.
    If not found, they can create a new ingredient.
    """
    # Check for existing barcode
    existing_barcode = (
        db.query(ProductBarcode)
        .filter(ProductBarcode.barcode == barcode)
        .filter(ProductBarcode.is_active == True)
        .first()
    )
    
    if existing_barcode:
        product = db.query(Product).filter(Product.id == existing_barcode.product_id).first()
        if product:
            return {
                "found": True,
                "product": {
                    "id": str(product.id),
                    "name": product.name,
                    "category": product.category,
                    "base_unit": product.base_unit,
                    "description": product.description,
                    "is_global": product.is_global,
                },
                "barcode": {
                    "format": existing_barcode.format,
                    "type": existing_barcode.type,
                },
                "message": f"Barcode already used by '{product.name}'. You can allocate this product to your location."
            }
    
    return {
        "found": False,
        "message": "Barcode not found. You can create a new ingredient with this barcode."
    }


@router.get("/pool/available")
def list_available_pool_ingredients(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    organization_id: UUID = Query(..., description="Organization to filter by"),
    location_id: str = Query(..., description="Location to check availability"),
    category: str | None = Query(None),
    search: str | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
):
    """
    List global ingredients available for allocation to a location.
    
    Returns products that are NOT already allocated to the specified location.
    """
    # Check permissions
    require_organization_access(db, current_user, organization_id)
    require_location_access(db, current_user, location_id)
    
    # Get already allocated product IDs for this location
    allocated_product_ids = [
        lp.product_id for lp in 
        db.query(LocationProduct.product_id)
        .filter(LocationProduct.location_id == location_id)
        .filter(LocationProduct.is_active == True)
        .all()
    ]
    
    # Build query for available products
    query = db.query(Product).filter(Product.is_active == True)
    
    # Exclude already allocated
    if allocated_product_ids:
        query = query.filter(~Product.id.in_(allocated_product_ids))
    
    # Filter by global or org-accessible products
    user_org_ids = [
        uo.organization_id for uo in current_user.user_organizations
        if uo.is_active
    ]
    
    query = query.filter(
        or_(
            Product.is_global == True,
            Product.organization_id.in_(user_org_ids) if user_org_ids else False
        )
    )
    
    # Apply filters
    if category:
        query = query.filter(Product.category.ilike(f"%{category}%"))
    if search:
        query = query.filter(
            or_(
                Product.name.ilike(f"%{search}%"),
                Product.description.ilike(f"%{search}%")
            )
        )
    
    products = query.offset(skip).limit(limit).all()
    
    return {
        "items": [
            {
                "id": str(p.id),
                "name": p.name,
                "category": p.category,
                "base_unit": p.base_unit,
                "description": p.description,
                "is_global": p.is_global,
            }
            for p in products
        ],
        "total": query.count(),
        "skip": skip,
        "limit": limit,
    }


@router.get("/pool/suppliers/{supplier_id}/products")
def list_supplier_pool_products(
    supplier_id: UUID,
    location_id: str = Query(..., description="Location to check allocation status for"),
    search: str | None = Query(None, description="Search by product name/category/sku/barcode"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List products linked to a supplier and indicate whether they are already
    allocated to the specified location ingredient pool.

    This is used by mobile "add from supplier" flow.
    """
    from app.models.supplier import Supplier, SupplierAccount, SupplierProduct

    require_location_access(db, current_user, location_id)

    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found",
        )

    # Supplier must be active for this location
    supplier_account = (
        db.query(SupplierAccount)
        .filter(SupplierAccount.supplier_id == supplier_id)
        .filter(SupplierAccount.location_id == location_id)
        .filter(SupplierAccount.is_active == True)
        .first()
    )
    if not supplier_account:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Supplier is not linked to this location",
        )

    query = (
        db.query(Product, SupplierProduct)
        .join(SupplierProduct, SupplierProduct.product_id == Product.id)
        .filter(SupplierProduct.supplier_id == supplier_id)
        .filter(SupplierProduct.is_available == True)
        .filter(Product.is_active == True)
        .order_by(Product.name.asc())
    )

    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(search_term),
                Product.category.ilike(search_term),
                Product.sku.ilike(search_term),
                Product.barcodes.any(ProductBarcode.barcode.ilike(search_term)),
            )
        )

    total = query.count()
    rows = query.offset(skip).limit(limit).all()

    product_ids = [product.id for product, _ in rows]
    already_allocated_ids = set()
    if product_ids:
        already_allocated_ids = {
            lp.product_id
            for lp in db.query(LocationProduct)
            .filter(LocationProduct.location_id == location_id)
            .filter(LocationProduct.is_active == True)
            .filter(LocationProduct.product_id.in_(product_ids))
            .all()
        }

    items = []
    for product, supplier_product in rows:
        primary_barcode = _resolve_primary_barcode(product, product.organization_id)
        package_variants = _resolve_package_variants(product)

        items.append(
            {
                "id": str(product.id),
                "name": product.name,
                "category": product.category,
                "sku": product.sku,
                "base_unit": product.base_unit,
                "barcode": primary_barcode,
                "package_variants": package_variants,
                "already_in_pool": product.id in already_allocated_ids,
                "supplier": {
                    "id": str(supplier.id),
                    "name": supplier.name,
                },
                "supplier_pricing": {
                    "price": str(supplier_product.price),
                    "unit": supplier_product.unit,
                    "quantity": supplier_product.quantity,
                    "unit_price": str(supplier_product.unit_price),
                },
            }
        )

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit,
    }


# =============================================================================
# LOCATION PRODUCT ALLOCATION ENDPOINTS
# =============================================================================

@router.post("/locations/{location_id}/allocate", response_model=LocationProductResponse)
def allocate_product_to_location(
    location_id: str,
    body: LocationProductAllocateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Allocate an existing product from the global pool to a location.
    
    This creates a location_product record linking the product to the location.
    """
    # Validate permissions
    require_location_access(db, current_user, location_id)

    from app.models.location import Location

    location = db.query(Location).filter(Location.id == str(location_id)).first()
    if not location:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location not found"
        )

    # Always trust location org context for allocation.
    # Client-provided organization_id can be stale (e.g., old cached user/org),
    # and location access is already enforced above.
    resolved_organization_id = location.organization_id
    
    # Check if product exists
    product = db.query(Product).filter(Product.id == body.product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Check if already allocated
    existing = (
        db.query(LocationProduct)
        .filter(
            LocationProduct.location_id == location_id,
            LocationProduct.product_id == body.product_id
        )
        .first()
    )
    
    if existing:
        if existing.is_active:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Product already allocated to this location"
            )
        else:
            # Reactivate
            existing.is_active = True
            existing.notes = body.notes
            db.commit()
            db.refresh(existing)
            return existing
    
    # Create new allocation
    allocation = LocationProduct(
        id=uuid4(),
        location_id=location_id,
        product_id=body.product_id,
        organization_id=resolved_organization_id,
        added_by=current_user.id,
        is_active=True,
        notes=body.notes,
    )
    db.add(allocation)
    db.commit()
    db.refresh(allocation)
    
    return allocation


@router.get("/locations/{location_id}/products", response_model=List[LocationProductWithDetails])
def list_location_products(
    location_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    category: str | None = Query(None),
    is_active: bool | None = Query(None),
    search: str | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
):
    """
    List all products allocated to a specific location.
    
    Includes product details and pricing information.
    """
    # Check permissions
    require_location_access(db, current_user, location_id)
    
    # Build query
    query = (
        db.query(LocationProduct, Product)
        .join(Product, LocationProduct.product_id == Product.id)
        .filter(LocationProduct.location_id == location_id)
    )
    
    if is_active is not None:
        query = query.filter(LocationProduct.is_active == is_active)
    else:
        query = query.filter(LocationProduct.is_active == True)
    
    if category:
        query = query.filter(Product.category.ilike(f"%{category}%"))
    
    if search:
        query = query.filter(
            or_(
                Product.name.ilike(f"%{search}%"),
                Product.description.ilike(f"%{search}%")
            )
        )
    
    results = query.offset(skip).limit(limit).all()
    
    # Build response with details
    response_items = []
    for lp, product in results:
        item = LocationProductWithDetails(
            id=lp.id,
            location_id=lp.location_id,
            product_id=lp.product_id,
            organization_id=lp.organization_id,
            is_active=lp.is_active,
            notes=lp.notes,
            added_by=lp.added_by,
            added_at=lp.added_at,
            product_name=product.name,
            product_category=product.category,
            product_base_unit=product.base_unit,
            added_by_name=None,  # Could be populated with a join
        )
        response_items.append(item)
    
    return response_items


@router.delete("/locations/{location_id}/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_product_from_location(
    location_id: str,
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Remove a product from a location (soft delete by setting is_active=False).
    """
    # Check permissions
    require_location_access(db, current_user, location_id)
    
    # Find allocation
    allocation = (
        db.query(LocationProduct)
        .filter(
            LocationProduct.location_id == location_id,
            LocationProduct.product_id == product_id
        )
        .first()
    )
    
    if not allocation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found at this location"
        )
    
    # Soft delete
    allocation.is_active = False
    db.commit()
    
    return None


# =============================================================================
# LOCATION-SPECIFIC PRICING ENDPOINTS
# =============================================================================

@router.get("/locations/{location_id}/products/{product_id}/pricing")
def get_product_pricing(
    location_id: str,
    product_id: UUID,
    supplier_id: UUID | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get current pricing for a product at a specific location.
    
    Returns active pricing records, optionally filtered by supplier.
    """
    # Check permissions
    require_location_access(db, current_user, location_id)
    
    # Get current pricing
    query = (
        db.query(SupplierProductPricing)
        .filter(SupplierProductPricing.product_id == product_id)
        .filter(SupplierProductPricing.is_active == True)
        .filter(
            or_(
                SupplierProductPricing.location_id == location_id,
                SupplierProductPricing.location_id == None  # Global pricing
            )
        )
    )
    
    if supplier_id:
        query = query.filter(SupplierProductPricing.supplier_id == supplier_id)
    
    # Order by most recent effective date
    pricings = query.order_by(SupplierProductPricing.effective_from.desc()).all()
    
    return {
        "location_id": location_id,
        "product_id": str(product_id),
        "pricings": [
            {
                "id": str(p.id),
                "supplier_id": str(p.supplier_id),
                "price": str(p.price),
                "unit": p.unit,
                "quantity": p.quantity,
                "unit_price": str(p.unit_price),
                "effective_from": p.effective_from.isoformat() if p.effective_from else None,
                "source_type": p.source_type,
                "order_id": str(p.order_id) if p.order_id else None,
            }
            for p in pricings
        ]
    }


@router.post("/locations/{location_id}/products/{product_id}/pricing", response_model=SupplierProductPricingResponse)
def set_product_pricing(
    location_id: str,
    product_id: UUID,
    body: SupplierProductPricingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Set manual pricing for a product at a specific location.
    
    Creates a new pricing record. Previous pricing is automatically expired.
    """
    # Check permissions - need update pricing permission
    require_location_access(db, current_user, location_id)
    
    # Validate supplier
    from app.models.supplier import Supplier
    supplier = db.query(Supplier).filter(Supplier.id == body.supplier_id).first()
    if not supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found"
        )
    
    # Validate product
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Create pricing record
    pricing = SupplierProductPricing(
        supplier_id=body.supplier_id,
        product_id=product_id,
        location_id=location_id,
        price=body.price,
        unit=body.unit,
        quantity=body.quantity,
        unit_price=body.unit_price,
        source_type="MANUAL",
        notes=body.notes,
        created_by=current_user.id,
    )
    db.add(pricing)
    db.commit()
    db.refresh(pricing)
    
    return pricing


@router.get("/locations/{location_id}/products/{product_id}/pricing/history")
def get_pricing_history(
    location_id: str,
    product_id: UUID,
    supplier_id: UUID | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get pricing history for a product at a specific location.
    """
    # Check permissions
    require_location_access(db, current_user, location_id)
    
    # Build query
    query = (
        db.query(SupplierProductPricing)
        .filter(SupplierProductPricing.product_id == product_id)
        .filter(
            or_(
                SupplierProductPricing.location_id == location_id,
                SupplierProductPricing.location_id == None
            )
        )
    )
    
    if supplier_id:
        query = query.filter(SupplierProductPricing.supplier_id == supplier_id)
    
    history = query.order_by(SupplierProductPricing.effective_from.desc()).offset(skip).limit(limit).all()
    
    return {
        "location_id": location_id,
        "product_id": str(product_id),
        "history": [
            {
                "id": str(h.id),
                "supplier_id": str(h.supplier_id),
                "price": str(h.price),
                "unit": h.unit,
                "unit_price": str(h.unit_price),
                "effective_from": h.effective_from.isoformat() if h.effective_from else None,
                "effective_until": h.effective_until.isoformat() if h.effective_until else None,
                "is_active": h.is_active,
                "source_type": h.source_type,
                "created_by": str(h.created_by) if h.created_by else None,
                "created_at": h.created_at.isoformat() if h.created_at else None,
            }
            for h in history
        ]
    }
