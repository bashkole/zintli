from django.core.management.base import BaseCommand
from cookbook.models import Organization, Space, User

class Command(BaseCommand):
    help = 'Create a default organization if none exists'

    def handle(self, *args, **options):
        self.stdout.write("🔍 Checking for existing organizations...")
        
        # Check if any organizations exist
        orgs = Organization.objects.all()
        self.stdout.write(f"Found {orgs.count()} organizations:")
        for org in orgs:
            self.stdout.write(f"  - ID: {org.id}, Name: {org.name}")
        
        if orgs.exists():
            self.stdout.write("✅ Organizations already exist, no need to create default")
            return
        
        self.stdout.write("❌ No organizations found, creating default...")
        
        # Get the first space and user
        first_space = Space.objects.first()
        first_user = User.objects.first()
        
        if not first_space:
            self.stdout.write("❌ No space found, cannot create organization")
            return
        
        if not first_user:
            self.stdout.write("❌ No user found, cannot create organization")
            return
        
        self.stdout.write(f"Using space: {first_space.name} (ID: {first_space.id})")
        self.stdout.write(f"Using user: {first_user.username} (ID: {first_user.id})")
        
        # Create default organization
        default_org = Organization.objects.create(
            name='Default Organization',
            description='Default organization for site creation',
            is_active=True,
            created_by=first_user
        )
        
        self.stdout.write(f"✅ Created default organization: {default_org.name} (ID: {default_org.id})")
        
        # Link space to organization if not already linked
        if not first_space.organization:
            first_space.organization = default_org
            first_space.save()
            self.stdout.write(f"✅ Linked space '{first_space.name}' to organization '{default_org.name}'")
        
        self.stdout.write("✅ Default organization setup complete!")
