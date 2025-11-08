import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create system roles
  const systemRoles = [
    {
      name: 'super_admin',
      description: 'Full system access across all organizations',
      permissions: ['*'],
      isSystemRole: true,
    },
    {
      name: 'organization_admin',
      description: 'Full access within organization',
      permissions: ['users:manage', 'locations:manage', 'recipes:manage', 'organizations:manage'],
      isSystemRole: true,
    },
    {
      name: 'operations_manager',
      description: 'Operations management within organization',
      permissions: ['users:read', 'locations:manage', 'recipes:manage'],
      isSystemRole: true,
    },
    {
      name: 'location_manager',
      description: 'Management access to assigned locations',
      permissions: ['users:read', 'locations:read', 'recipes:manage'],
      isSystemRole: true,
    },
    {
      name: 'procurement_team',
      description: 'Procurement and supplier management',
      permissions: ['users:read', 'locations:read', 'recipes:read'],
      isSystemRole: true,
    },
    {
      name: 'chef',
      description: 'Recipe creation and management',
      permissions: ['recipes:manage', 'locations:read'],
      isSystemRole: true,
    },
    {
      name: 'staff',
      description: 'Basic access to assigned location data',
      permissions: ['recipes:read', 'locations:read'],
      isSystemRole: true,
    },
  ];

  console.log('📝 Creating system roles...');
  for (const roleData of systemRoles) {
    await prisma.role.upsert({
      where: { name: roleData.name },
      update: roleData,
      create: roleData,
    });
  }

  console.log('✅ System roles seeded successfully. No demo data was created.');
}

main()
  .catch((e) => {
    console.error('❌ Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
