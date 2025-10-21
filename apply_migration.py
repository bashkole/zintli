#!/usr/bin/env python3
"""
Script to apply the missing migration for SupplierAccount organization field
"""
import os
import sys
import django

# Add the project directory to the Python path
sys.path.append('/var/www/vhosts/zintli.app/httpdocs')

# Set up Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'zintli.settings')
django.setup()

from django.db import connection
from django.core.management import execute_from_command_line

def apply_migration():
    """Apply the missing migration"""
    
    print("🔍 Checking database schema...")
    
    # Check if organization_id column exists in SupplierAccount table
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'cookbook_supplieraccount' 
            AND column_name = 'organization_id'
        """)
        result = cursor.fetchone()
        
        if result:
            print("✅ organization_id column already exists")
            return True
        else:
            print("❌ organization_id column missing, applying migration...")
    
    try:
        # Apply the migration
        print("🚀 Applying migration 0235...")
        execute_from_command_line(['manage.py', 'migrate', 'cookbook', '0235'])
        print("✅ Migration applied successfully")
        return True
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        return False

if __name__ == "__main__":
    try:
        success = apply_migration()
        if success:
            print("🎉 Database schema updated successfully!")
        else:
            print("⚠️ Migration failed - manual intervention required")
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
