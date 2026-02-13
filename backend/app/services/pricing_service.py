"""
Pricing Service

Handles business logic for location-specific product pricing and history tracking.
"""

from uuid import UUID
from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func

from app.models.supplier_product_pricing import SupplierProductPricing


class PricingService:
    """Service for managing supplier product pricing"""
    
    @staticmethod
    def get_current_pricing(
        db: Session,
        product_id: UUID,
        location_id: Optional[str] = None,
        supplier_id: Optional[UUID] = None
    ) -> List[SupplierProductPricing]:
        """
        Get current active pricing for a product.
        
        Returns pricing records that are:
        - Active
        - Not expired (effective_until is NULL or in future)
        - For the specified location (or global if location_id is None)
        """
        query = (
            db.query(SupplierProductPricing)
            .filter(SupplierProductPricing.product_id == product_id)
            .filter(SupplierProductPricing.is_active == True)
            .filter(
                or_(
                    SupplierProductPricing.effective_until == None,
                    SupplierProductPricing.effective_until > datetime.utcnow()
                )
            )
        )
        
        if location_id:
            # Get location-specific and global pricing
            query = query.filter(
                or_(
                    SupplierProductPricing.location_id == location_id,
                    SupplierProductPricing.location_id == None
                )
            )
        else:
            # Only global pricing
            query = query.filter(SupplierProductPricing.location_id == None)
        
        if supplier_id:
            query = query.filter(SupplierProductPricing.supplier_id == supplier_id)
        
        # Order by most recent effective date
        return query.order_by(SupplierProductPricing.effective_from.desc()).all()
    
    @staticmethod
    def get_pricing_history(
        db: Session,
        product_id: UUID,
        location_id: Optional[str] = None,
        supplier_id: Optional[UUID] = None,
        skip: int = 0,
        limit: int = 50
    ) -> List[SupplierProductPricing]:
        """
        Get pricing history for a product.
        
        Returns all pricing records including expired ones.
        """
        query = (
            db.query(SupplierProductPricing)
            .filter(SupplierProductPricing.product_id == product_id)
        )
        
        if location_id:
            query = query.filter(
                or_(
                    SupplierProductPricing.location_id == location_id,
                    SupplierProductPricing.location_id == None
                )
            )
        
        if supplier_id:
            query = query.filter(SupplierProductPricing.supplier_id == supplier_id)
        
        return (
            query.order_by(SupplierProductPricing.effective_from.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )
    
    @staticmethod
    def set_manual_pricing(
        db: Session,
        supplier_id: UUID,
        product_id: UUID,
        location_id: str,
        price: Decimal,
        unit: str,
        quantity: int,
        unit_price: Decimal,
        created_by: UUID,
        notes: Optional[str] = None,
        effective_from: Optional[datetime] = None
    ) -> SupplierProductPricing:
        """
        Set manual pricing for a product at a location.
        
        Creates a new pricing record. The database trigger will auto-expire
        previous pricing for the same supplier/product/location combination.
        """
        pricing = SupplierProductPricing(
            supplier_id=supplier_id,
            product_id=product_id,
            location_id=location_id,
            price=price,
            unit=unit,
            quantity=quantity,
            unit_price=unit_price,
            effective_from=effective_from or datetime.utcnow(),
            source_type="MANUAL",
            notes=notes,
            created_by=created_by,
        )
        db.add(pricing)
        db.commit()
        db.refresh(pricing)
        
        return pricing
    
    @staticmethod
    def record_order_pricing(
        db: Session,
        order_id: UUID,
        supplier_id: UUID,
        product_id: UUID,
        location_id: str,
        price: Decimal,
        unit: str,
        quantity: int,
        unit_price: Decimal,
        created_by: UUID
    ) -> SupplierProductPricing:
        """
        Record pricing from an order.
        
        This creates a pricing record with source_type='ORDER' linked to the order.
        """
        pricing = SupplierProductPricing(
            supplier_id=supplier_id,
            product_id=product_id,
            location_id=location_id,
            price=price,
            unit=unit,
            quantity=quantity,
            unit_price=unit_price,
            effective_from=datetime.utcnow(),
            source_type="ORDER",
            order_id=order_id,
            created_by=created_by,
        )
        db.add(pricing)
        db.commit()
        db.refresh(pricing)
        
        return pricing
    
    @staticmethod
    def get_best_price(
        db: Session,
        product_id: UUID,
        location_id: str
    ) -> Optional[SupplierProductPricing]:
        """
        Get the best (lowest unit price) current pricing for a product at a location.
        
        Considers both location-specific and global pricing.
        """
        pricing = (
            db.query(SupplierProductPricing)
            .filter(SupplierProductPricing.product_id == product_id)
            .filter(SupplierProductPricing.is_active == True)
            .filter(
                or_(
                    SupplierProductPricing.effective_until == None,
                    SupplierProductPricing.effective_until > datetime.utcnow()
                )
            )
            .filter(
                or_(
                    SupplierProductPricing.location_id == location_id,
                    SupplierProductPricing.location_id == None
                )
            )
            .order_by(SupplierProductPricing.unit_price.asc())
            .first()
        )
        
        return pricing
    
    @staticmethod
    def expire_pricing(
        db: Session,
        pricing_id: UUID,
        expired_by: UUID,
        effective_until: Optional[datetime] = None
    ) -> bool:
        """
        Manually expire a pricing record.
        
        Returns True if successful, False if not found.
        """
        pricing = (
            db.query(SupplierProductPricing)
            .filter(SupplierProductPricing.id == pricing_id)
            .first()
        )
        
        if not pricing:
            return False
        
        pricing.is_active = False
        pricing.effective_until = effective_until or datetime.utcnow()
        pricing.updated_at = datetime.utcnow()
        db.commit()
        
        return True
    
    @staticmethod
    def get_price_statistics(
        db: Session,
        product_id: UUID,
        location_id: Optional[str] = None,
        days: int = 90
    ) -> dict:
        """
        Get price statistics for a product over a time period.
        
        Returns min, max, average, and latest prices.
        """
        from_date = datetime.utcnow() - __import__('datetime').timedelta(days=days)
        
        query = (
            db.query(SupplierProductPricing)
            .filter(SupplierProductPricing.product_id == product_id)
            .filter(SupplierProductPricing.created_at >= from_date)
        )
        
        if location_id:
            query = query.filter(
                or_(
                    SupplierProductPricing.location_id == location_id,
                    SupplierProductPricing.location_id == None
                )
            )
        
        pricings = query.all()
        
        if not pricings:
            return {
                "product_id": str(product_id),
                "location_id": location_id,
                "period_days": days,
                "count": 0,
                "min_price": None,
                "max_price": None,
                "avg_price": None,
                "latest_price": None,
            }
        
        prices = [float(p.unit_price) for p in pricings]
        
        return {
            "product_id": str(product_id),
            "location_id": location_id,
            "period_days": days,
            "count": len(prices),
            "min_price": min(prices),
            "max_price": max(prices),
            "avg_price": sum(prices) / len(prices),
            "latest_price": float(pricings[-1].unit_price),
        }
    
    @staticmethod
    def bulk_update_from_order(
        db: Session,
        order_id: UUID,
        location_id: str,
        order_lines: List[dict],
        created_by: UUID
    ) -> List[SupplierProductPricing]:
        """
        Create pricing records from all lines in an order.
        
        order_lines should be list of dicts with:
        - supplier_id
        - product_id
        - price
        - unit
        - quantity
        - unit_price
        """
        created_records = []
        
        for line in order_lines:
            pricing = PricingService.record_order_pricing(
                db=db,
                order_id=order_id,
                supplier_id=line['supplier_id'],
                product_id=line['product_id'],
                location_id=location_id,
                price=line['price'],
                unit=line['unit'],
                quantity=line['quantity'],
                unit_price=line['unit_price'],
                created_by=created_by
            )
            created_records.append(pricing)
        
        return created_records