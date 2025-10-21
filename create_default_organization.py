#!/usr/bin/env python3
"""
Script to create a default organization if none exists
"""
import os
import sys
import django

# Add the project directory to the Python path
sys.path.append('/var/www/vhosts/zintli.app/httpdocs')

# Set up Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'zintli.settings')
django.setup()

from cookbook.models import Organization, Space, User

def create_default_organization():
    """Create a default organization if none exists"""
    
    print("🔍 Checking for existing organizations...")
    
    # Check if any organizations exist
    orgs = Organization.objects.all()
    print(f"Found {orgs.count()} organizations:")
    for org in orgs:
        print(f"  - ID: {org.id}, Name: {org.name}")
    
    if orgs.exists():
        print("✅ Organizations already exist, no need to create default")
        return
    
    print("❌ No organizations found, creating default...")
    
    # Get the first space and user
    first_space = Space.objects.first()
    first_user = User.objects.first()
    
    if not first_space:
        print("❌ No space found, cannot create organization")
        return
    
    if not first_user:
        print("❌ No user found, cannot create organization")
        return
    
    print(f"Using space: {first_space.name} (ID: {first_space.id})")
    print(f"Using user: {first_user.username} (ID: {first_user.id})")
    
    # Create default organization
    default_org = Organization.objects.create(
        name='Default Organization',
        description='Default organization for site creation',
        is_active=True,
        created_by=first_user
    )
    
    print(f"✅ Created default organization: {default_org.name} (ID: {default_org.id})")
    
    # Link space to organization if not already linked
    if not first_space.organization:
        first_space.organization = default_org
        first_space.save()
        print(f"✅ Linked space '{first_space.name}' to organization '{default_org.name}'")
    
    return default_org

if __name__ == "__main__":
    try:
        create_default_organization()
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
