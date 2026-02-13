"""Permission and locking service for multi-tenant resource management"""

from uuid import UUID
from typing import Tuple, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.product import Product, ProductChangeHistory
from app.models.user import User, UserOrganization
from app.models.supplier import Supplier
from app.models.recipe import Recipe
from app.models.role import Role


class PermissionService:
    """Service for checking permissions and resource locking"""
    
    @staticmethod
    def is_super_admin(user: User) -> bool:
        """Check if user has super admin role"""
        return user.role.is_super_admin if user.role else False
    
    @staticmethod
    def can_edit_product(
        db: Session,
        product: Product,
        user: User,
        organization_id: Optional[UUID] = None
    ) -> Tuple[bool, str]:
        """
        Determine if a product can be edited based on locking rules.
        
        Rules:
        1. Super admins can always edit
        2. Not locked - can edit
        3. Internal supplier - editable
        4. Only used in batch recipes - editable
        5. Otherwise - locked, cannot edit
        
        Returns:
            Tuple of (can_edit: bool, reason: str)
        """
        # Rule 1: Super admins can always edit
        if PermissionService.is_super_admin(user):
            return (True, "Super admin access")
        
        # Rule 2: Not locked - can edit
        if not product.is_locked:
            return (True, "Product not locked")
        
        # Rule 3: Check if from internal supplier
        supplier_type = PermissionService._get_product_supplier_type(db, product.id)
        if supplier_type == "INTERNAL":
            return (True, "Internal supplier - not shared")
        
        # Rule 4: Check if only used in batch recipes
        has_non_batch_usage = PermissionService._has_non_batch_recipe_usage(db, product.id)
        if not has_non_batch_usage:
            return (True, "Only used in batch recipes")
        
        # Default: Locked and cannot edit
        return (False, "Product is locked. Contact super admin for changes.")
    
    @staticmethod
    def _get_product_supplier_type(db: Session, product_id: UUID) -> Optional[str]:
        """Get the supplier type for a product"""
        from app.models.supplier import SupplierProduct
        
        result = (
            db.query(Supplier.supplier_type)
            .join(SupplierProduct, Supplier.id == SupplierProduct.supplier_id)
            .filter(SupplierProduct.product_id == product_id)
            .first()
        )
        return result[0] if result else None
    
    @staticmethod
    def _has_non_batch_recipe_usage(db: Session, product_id: UUID) -> bool:
        """Check if product is used in non-batch recipes"""
        from app.models.recipe import RecipeIngredientUsage
        
        result = (
            db.query(RecipeIngredientUsage)
            .join(Recipe, RecipeIngredientUsage.recipe_id == Recipe.id)
            .filter(
                RecipeIngredientUsage.product_id == product_id,
                RecipeIngredientUsage.is_active == True,
                Recipe.recipe_type != "BATCH"
            )
            .first()
        )
        return result is not None
    
    @staticmethod
    def should_auto_lock_product(db: Session, product_id: UUID) -> bool:
        """
        Determine if product should be auto-locked based on usage.
        
        Lock if:
        - External/global supplier AND
        - Used in non-batch recipes
        """
        supplier_type = PermissionService._get_product_supplier_type(db, product_id)
        has_non_batch = PermissionService._has_non_batch_recipe_usage(db, product_id)
        
        # Lock if: external supplier AND used in non-batch recipes
        return has_non_batch and (supplier_type is None or supplier_type == "EXTERNAL")
    
    @staticmethod
    def require_edit_reason(product: Product, user: User) -> bool:
        """Determine if edit reason is required"""
        return product.is_locked and PermissionService.is_super_admin(user)
    
    @staticmethod
    def check_organization_access(
        db: Session,
        user: User,
        organization_id: UUID,
        require_active: bool = True
    ) -> bool:
        """Check if user has access to an organization"""
        # Super admins have access to all organizations
        if PermissionService.is_super_admin(user):
            return True

        # Legacy single-organization users (not yet fully migrated to user_organizations)
        # should still be able to access their own organization context.
        if user.organization_id and user.organization_id == organization_id:
            return True
        
        query = (
            db.query(UserOrganization)
            .filter(
                UserOrganization.user_id == user.id,
                UserOrganization.organization_id == organization_id
            )
        )
        
        if require_active:
            query = query.filter(UserOrganization.is_active == True)
        
        return query.first() is not None
    
    @staticmethod
    def get_user_organizations(db: Session, user: User, active_only: bool = True):
        """Get all organizations a user belongs to"""
        if PermissionService.is_super_admin(user):
            # Super admins can access all organizations
            from app.models.organization import Organization
            query = db.query(Organization)
            if active_only:
                query = query.filter(Organization.is_active == True)
            return query.all()
        
        query = (
            db.query(UserOrganization)
            .filter(UserOrganization.user_id == user.id)
        )
        
        if active_only:
            query = query.filter(UserOrganization.is_active == True)
        
        user_orgs = query.all()
        return [uo.organization for uo in user_orgs]
    
    @staticmethod
    def log_product_change(
        db: Session,
        product_id: UUID,
        user_id: UUID,
        field_changed: str,
        old_value: Optional[str],
        new_value: Optional[str],
        reason: Optional[str] = None,
        ip_address: Optional[str] = None
    ) -> ProductChangeHistory:
        """Log a change to a product for audit trail"""
        change = ProductChangeHistory(
            product_id=product_id,
            changed_by=user_id,
            field_changed=field_changed,
            old_value=old_value,
            new_value=new_value,
            reason=reason,
            ip_address=ip_address
        )
        db.add(change)
        db.commit()
        return change
    
    @staticmethod
    def unlock_product(
        db: Session,
        product: Product,
        user: User,
        reason: str
    ) -> None:
        """Unlock a product (super admin only)"""
        if not PermissionService.is_super_admin(user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only super admins can unlock products"
            )
        
        if not reason:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unlock reason is required"
            )
        
        # Log the unlock action
        PermissionService.log_product_change(
            db=db,
            product_id=product.id,
            user_id=user.id,
            field_changed="is_locked",
            old_value="true",
            new_value="false",
            reason=f"UNLOCK: {reason}"
        )
        
        # Unlock the product
        product.is_locked = False
        product.locked_by = None
        db.commit()
    
    @staticmethod
    def lock_product(
        db: Session,
        product: Product,
        user: User,
        reason: Optional[str] = None
    ) -> None:
        """Lock a product"""
        if not product.is_locked:
            PermissionService.log_product_change(
                db=db,
                product_id=product.id,
                user_id=user.id,
                field_changed="is_locked",
                old_value="false",
                new_value="true",
                reason=f"LOCK: {reason or 'Auto-locked by system'}"
            )
            
            product.is_locked = True
            product.locked_by = user.id
            db.commit()


def require_product_edit_permission(
    db: Session,
    product: Product,
    user: User,
    edit_reason: Optional[str] = None
) -> None:
    """
    FastAPI dependency-style function to check product edit permissions.
    Raises HTTPException if not allowed.
    """
    can_edit, reason = PermissionService.can_edit_product(db, product, user)
    
    if not can_edit:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Cannot edit product: {reason}"
        )
    
    # Check if edit reason is required
    if PermissionService.require_edit_reason(product, user) and not edit_reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Edit reason is required for locked products"
        )


def require_organization_access(
    db: Session,
    user: User,
    organization_id: UUID
) -> None:
    """
    FastAPI dependency-style function to check organization access.
    Raises HTTPException if not allowed.
    """
    if not PermissionService.check_organization_access(db, user, organization_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied for this organization"
        )


def require_super_admin(user: User) -> None:
    """
    FastAPI dependency-style function to check super admin status.
    Raises HTTPException if not super admin.
    """
    if not PermissionService.is_super_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super admin access required"
        )


def require_location_access(
    db: Session,
    user: User,
    location_id: str,
    require_admin: bool = False
) -> None:
    """
    FastAPI dependency-style function to check location access.
    
    Rules:
    - Super admins have access to all locations
    - Admin users have access to all locations within their organizations
    - Standard users have access only to their assigned locations
    
    Raises HTTPException if not allowed.
    """
    from app.models.location import Location
    from app.models.user_location_assignment import UserLocationAssignment
    
    # Super admins have access to all locations
    if PermissionService.is_super_admin(user):
        return
    
    # Check if user has direct location assignment
    # user_location_assignments.user_id is stored as String(36), while users.id is UUID.
    # Cast UUID to string to avoid Postgres operator errors (varchar = uuid) that surface as 500s.
    direct_assignment = (
        db.query(UserLocationAssignment)
        .filter(
            UserLocationAssignment.user_id == str(user.id),
            UserLocationAssignment.location_id == location_id,
            UserLocationAssignment.is_active == True
        )
        .first()
    )
    
    if direct_assignment:
        return
    
    # Check if user is admin of the organization that owns this location
    location = db.query(Location).filter(Location.id == location_id).first()
    if not location:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location not found"
        )
    
    # Check if user is admin/manager of the location's organization
    user_org = (
        db.query(UserOrganization)
        .filter(
            UserOrganization.user_id == user.id,
            UserOrganization.organization_id == location.organization_id,
            UserOrganization.is_active == True
        )
        .first()
    )
    
    if user_org:
        # User belongs to the org, check if they have elevated privileges.
        # NOTE:
        # - Role.is_super_admin is commonly used for global/system admin semantics.
        # - Organization-level admins/managers may not have is_super_admin=True.
        #   They still should access org locations.
        from app.models.role import Role
        role = db.query(Role).filter(Role.id == user_org.role_id).first()
        if role:
            role_name = (role.name or "").strip().lower()
            privileged_org_roles = {"organization_admin", "manager", "admin", "super_admin"}
            if role.is_super_admin or role_name in privileged_org_roles:
                return
    
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Access denied for this location"
    )
