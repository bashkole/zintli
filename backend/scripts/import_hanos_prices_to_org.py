#!/usr/bin/env python3
"""
Script to populate product_organizations table with Hanos invoice price data.
This ensures prices are properly stored in the dedicated table for API access.
"""

import os
import sys
import json

# Add backend to path
sys.path.insert(0, '/var/www/vhosts/zintli.app/httpdocs/backend')

from sqlalchemy import create_engine, text
from app.config import get_settings

ORG_ID = '00000000-0000-0000-0000-000000000000'

def main():
    settings = get_settings()
    engine = create_engine(settings.database_url)
    
    with engine.begin() as conn:
        # Get Hanos supplier ID
        hanos_id = conn.execute(
            text("SELECT id FROM suppliers WHERE LOWER(name) = 'hanos' AND organization_id = :org LIMIT 1"),
            {'org': ORG_ID}
        ).scalar()
        
        if not hanos_id:
            print("ERROR: Hanos supplier not found")
            return
        
        # Get all imported Hanos products with price data
        products = conn.execute(
            text("""
                SELECT id, name, extra_data, unit, base_unit
                FROM products
                WHERE organization_id = :org
                  AND category = 'Imported/Hanos'
                  AND COALESCE(extra_data->>'cost_per_pack', '') != ''
            """),
            {'org': ORG_ID}
        ).fetchall()
        
        print(f"Found {len(products)} imported Hanos products with prices")
        
        created = 0
        updated = 0
        
        for product in products:
            extra = product.extra_data or {}
            cost_per_pack = extra.get('cost_per_pack')
            pack_unit = extra.get('pack_unit') or product.unit
            pack_size = extra.get('pack_size')
            barcode = extra.get('barcode') or extra.get('upc')
            
            # Check if product_organization record exists
            existing = conn.execute(
                text("""
                    SELECT id FROM product_organizations
                    WHERE product_id = :pid AND organization_id = :org
                    LIMIT 1
                """),
                {'pid': product.id, 'org': ORG_ID}
            ).fetchone()
            
            if existing:
                # Update existing record
                conn.execute(
                    text("""
                        UPDATE product_organizations
                        SET cost_per_pack = :cost,
                            pack_unit = :pack_unit,
                            pack_size = :pack_size,
                            barcode = :barcode,
                            preferred_unit = :preferred_unit,
                            updated_at = NOW()
                        WHERE product_id = :pid AND organization_id = :org
                    """),
                    {
                        'pid': product.id,
                        'org': ORG_ID,
                        'cost': cost_per_pack,
                        'pack_unit': pack_unit,
                        'pack_size': pack_size,
                        'barcode': barcode,
                        'preferred_unit': pack_unit or product.unit
                    }
                )
                updated += 1
            else:
                # Create new record
                conn.execute(
                    text("""
                        INSERT INTO product_organizations (
                            id, product_id, organization_id, barcode,
                            preferred_unit, cost_per_pack, pack_unit, pack_size,
                            is_active, created_at, updated_at
                        )
                        VALUES (
                            gen_random_uuid(), :pid, :org, :barcode,
                            :preferred_unit, :cost, :pack_unit, :pack_size,
                            TRUE, NOW(), NOW()
                        )
                    """),
                    {
                        'pid': product.id,
                        'org': ORG_ID,
                        'barcode': barcode,
                        'preferred_unit': pack_unit or product.unit,
                        'cost': cost_per_pack,
                        'pack_unit': pack_unit,
                        'pack_size': pack_size
                    }
                )
                created += 1
        
        # Verify results
        total = conn.execute(
            text("SELECT COUNT(*) FROM product_organizations WHERE organization_id = :org"),
            {'org': ORG_ID}
        ).scalar()
        
        with_prices = conn.execute(
            text("""
                SELECT COUNT(*) FROM product_organizations
                WHERE organization_id = :org AND cost_per_pack IS NOT NULL
            """),
            {'org': ORG_ID}
        ).scalar()
        
        print(f"\nResults:")
        print(f"  - Created: {created}")
        print(f"  - Updated: {updated}")
        print(f"  - Total product_organizations: {total}")
        print(f"  - With prices: {with_prices}")

if __name__ == '__main__':
    main()