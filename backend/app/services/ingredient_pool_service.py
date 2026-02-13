"""
Ingredient Pool Service

Handles business logic for the global ingredient pool and location-based allocation.
"""

from uuid import UUID
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func

from app.models.product import Product, ProductBarcode
from app.models.location_product import LocationProduct
from app.models.user import User


class IngredientPoolService:
    """Service for managing the global ingredient pool and location allocations"""
    
    @staticmethod
    def lookup_by_barcode(
        db: Session,
        barcode: str
    ) -> Optional[dict]:
        """
        Lookup a product by barcode in the global pool.
        
        Returns product details if found, None otherwise.
        """
        existing_barcode = (
            db.query(ProductBarcode)
            .filter(ProductBarcode.barcode == barcode)
            .filter(ProductBarcode.is_active == True)
            .first()
        )
        
        if not existing_barcode:
            return None
        
        product = (
            db.query(Product)
            .filter(Product.id == existing_barcode.product_id)
            .first()
        )
        
        if not product:
            return None
        
        return {
            "product_id": product.id,
            "name": product.name,
            "category": product.category,
            "base_unit": product.base_unit,
            "description": product.description,
            "is_global": product.is_global,
            "barcode_format": existing_barcode.format,
            "barcode_type": existing_barcode.type,
        }
    
    @staticmethod
    def get_available_for_location(
        db: Session,
        location_id: str,
        organization_id: UUID,
        user: User,
        category: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Product]:
        """
        Get products available for allocation to a location.
        
        Returns products that:
        - Are active
        - Are global or belong to user's organizations
        - Are NOT already allocated to this location
        """
        # Get already allocated product IDs
        allocated_ids = [
            lp.product_id for lp in 
            db.query(LocationProduct.product_id)
            .filter(LocationProduct.location_id == location_id)
            .filter(LocationProduct.is_active == True)
            .all()
        ]
        
        # Build query
        query = db.query(Product).filter(Product.is_active == True)
        
        # Exclude already allocated
        if allocated_ids:
            query = query.filter(~Product.id.in_(allocated_ids))
        
        # Filter by accessible organizations
        user_org_ids = [
            uo.organization_id for uo in user.user_organizations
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
        
        return query.offset(skip).limit(limit).all()
    
    @staticmethod
    def allocate_to_location(
        db: Session,
        location_id: str,
        product_id: UUID,
        organization_id: UUID,
        user_id: UUID,
        notes: Optional[str] = None
    ) -> LocationProduct:
        """
        Allocate a product from the global pool to a location.
        
        If allocation already exists but is inactive, reactivates it.
        """
        # Check for existing allocation
        existing = (
            db.query(LocationProduct)
            .filter(
                LocationProduct.location_id == location_id,
                LocationProduct.product_id == product_id
            )
            .first()
        )
        
        if existing:
            if existing.is_active:
                raise ValueError("Product already allocated to this location")
            
            # Reactivate
            existing.is_active = True
            existing.notes = notes
            db.commit()
            db.refresh(existing)
            return existing
        
        # Create new allocation
        allocation = LocationProduct(
            location_id=location_id,
            product_id=product_id,
            organization_id=organization_id,
            added_by=user_id,
            is_active=True,
            notes=notes,
        )
        db.add(allocation)
        db.commit()
        db.refresh(allocation)
        
        return allocation
    
    @staticmethod
    def remove_from_location(
        db: Session,
        location_id: str,
        product_id: UUID
    ) -> bool:
        """
        Remove a product from a location (soft delete).
        
        Returns True if successful, False if not found.
        """
        allocation = (
            db.query(LocationProduct)
            .filter(
                LocationProduct.location_id == location_id,
                LocationProduct.product_id == product_id
            )
            .first()
        )
        
        if not allocation:
            return False
        
        allocation.is_active = False
        db.commit()
        return True
    
    @staticmethod
    def get_location_products(
        db: Session,
        location_id: str,
        category: Optional[str] = None,
        is_active: Optional[bool] = True,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[dict]:
        """
        Get all products allocated to a location with product details.
        """
        from app.models.location import Location
        
        query = (
            db.query(LocationProduct, Product)
            .join(Product, LocationProduct.product_id == Product.id)
            .filter(LocationProduct.location_id == location_id)
        )
        
        if is_active is not None:
            query = query.filter(LocationProduct.is_active == is_active)
        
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
        
        return [
            {
                "allocation_id": lp.id,
                "location_id": lp.location_id,
                "product_id": lp.product_id,
                "organization_id": lp.organization_id,
                "is_active": lp.is_active,
                "notes": lp.notes,
                "added_by": lp.added_by,
                "added_at": lp.added_at,
                "product_name": product.name,
                "product_category": product.category,
                "product_base_unit": product.base_unit,
                "product_description": product.description,
            }
            for lp, product in results
        ]
    
    @staticmethod
    def is_product_allocated(
        db: Session,
        location_id: str,
        product_id: UUID
    ) -> bool:
        """Check if a product is already allocated to a location."""
        existing = (
            db.query(LocationProduct)
            .filter(
                LocationProduct.location_id == location_id,
                LocationProduct.product_id == product_id,
                LocationProduct.is_active == True
            )
            .first()
        )
        return existing is not None
    
    @staticmethod
    def get_allocation_count_for_product(
        db: Session,
        product_id: UUID
    ) -> int:
        """Get the number of locations this product is allocated to."""
        return (
            db.query(LocationProduct)
            .filter(
                LocationProduct.product_id == product_id,
                LocationProduct.is_active == True
            )
            .count()
        )