import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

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

  // Create default organization
  console.log('🏢 Creating default organization...');
  const defaultOrg = await prisma.organization.upsert({
    where: { name: 'Zintli Demo Organization' },
    update: {},
    create: {
      name: 'Zintli Demo Organization',
      description: 'Demo organization for testing and development',
      settings: {
        timezone: 'UTC',
        currency: 'USD',
        language: 'en',
      },
      createdBy: '00000000-0000-0000-0000-000000000000', // Placeholder UUID
    },
  });

  // Create default location
  console.log('📍 Creating default location...');
  const defaultLocation = await prisma.location.upsert({
    where: { 
      name_organizationId: {
        name: 'Main Kitchen',
        organizationId: defaultOrg.id,
      },
    },
    update: {},
    create: {
      name: 'Main Kitchen',
      description: 'Primary kitchen location',
      address: {
        street: '123 Food Street',
        city: 'Culinary City',
        state: 'CA',
        postalCode: '12345',
        country: 'USA',
      },
      settings: {
        timezone: 'America/Los_Angeles',
        currency: 'USD',
      },
      organizationId: defaultOrg.id,
      createdBy: '00000000-0000-0000-0000-000000000000', // Placeholder UUID
    },
  });

  // Create demo users
  console.log('👥 Creating demo users...');
  const demoUsers = [
    {
      email: 'admin@zintli.app',
      password: 'Admin123!',
      firstName: 'Admin',
      lastName: 'User',
      roleName: 'super_admin',
    },
    {
      email: 'manager@zintli.app',
      password: 'Manager123!',
      firstName: 'Operations',
      lastName: 'Manager',
      roleName: 'operations_manager',
    },
    {
      email: 'chef@zintli.app',
      password: 'Chef123!',
      firstName: 'Head',
      lastName: 'Chef',
      roleName: 'chef',
    },
    {
      email: 'staff@zintli.app',
      password: 'Staff123!',
      firstName: 'Kitchen',
      lastName: 'Staff',
      roleName: 'staff',
    },
  ];

  for (const userData of demoUsers) {
    const role = await prisma.role.findUnique({
      where: { name: userData.roleName },
    });

    if (role) {
      const passwordHash = await bcrypt.hash(userData.password, 12);
      
      await prisma.user.upsert({
        where: { email: userData.email },
        update: {},
        create: {
          email: userData.email,
          passwordHash,
          firstName: userData.firstName,
          lastName: userData.lastName,
          organizationId: defaultOrg.id,
          roleId: role.id,
          emailVerified: true,
        },
      });
    }
  }

  // Assign users to location
  console.log('🔗 Assigning users to location...');
  const users = await prisma.user.findMany({
    where: { organizationId: defaultOrg.id },
  });

  for (const user of users) {
    await prisma.userLocationAssignment.upsert({
      where: {
        userId_locationId: {
          userId: user.id,
          locationId: defaultLocation.id,
        },
      },
      update: {},
      create: {
        userId: user.id,
        locationId: defaultLocation.id,
        assignedBy: user.id, // Self-assigned for demo
      },
    });
  }

  // Create sample recipes
  console.log('🍳 Creating sample recipes...');
  const sampleRecipes = [
    {
      name: 'Classic Margherita Pizza',
      description: 'Traditional Italian pizza with fresh tomatoes, mozzarella, and basil',
      ingredients: [
        { name: 'Pizza Dough', quantity: 1, unit: 'ball', notes: 'Fresh made' },
        { name: 'San Marzano Tomatoes', quantity: 200, unit: 'g', notes: 'Crushed' },
        { name: 'Fresh Mozzarella', quantity: 150, unit: 'g', notes: 'Torn into pieces' },
        { name: 'Fresh Basil', quantity: 10, unit: 'leaves', notes: 'Whole leaves' },
        { name: 'Extra Virgin Olive Oil', quantity: 2, unit: 'tbsp', notes: 'High quality' },
        { name: 'Sea Salt', quantity: 1, unit: 'tsp', notes: 'To taste' },
      ],
      instructions: [
        { step: 1, instruction: 'Preheat oven to 500°F (260°C)', duration: 15 },
        { step: 2, instruction: 'Stretch pizza dough into a 12-inch circle', duration: 5 },
        { step: 3, instruction: 'Spread crushed tomatoes evenly over dough', duration: 2 },
        { step: 4, instruction: 'Distribute mozzarella pieces over tomatoes', duration: 2 },
        { step: 5, instruction: 'Drizzle with olive oil and sprinkle with salt', duration: 1 },
        { step: 6, instruction: 'Bake for 8-10 minutes until crust is golden', duration: 10 },
        { step: 7, instruction: 'Remove from oven and top with fresh basil leaves', duration: 1 },
      ],
      servings: 4,
      prepTime: 20,
      cookTime: 10,
      difficulty: 'MEDIUM',
      tags: ['Italian', 'Pizza', 'Vegetarian'],
      isShared: true,
    },
    {
      name: 'Chocolate Chip Cookies',
      description: 'Soft and chewy chocolate chip cookies perfect for any occasion',
      ingredients: [
        { name: 'All-Purpose Flour', quantity: 2.25, unit: 'cups', notes: 'Sifted' },
        { name: 'Baking Soda', quantity: 1, unit: 'tsp', notes: '' },
        { name: 'Salt', quantity: 1, unit: 'tsp', notes: '' },
        { name: 'Unsalted Butter', quantity: 1, unit: 'cup', notes: 'Room temperature' },
        { name: 'Brown Sugar', quantity: 0.75, unit: 'cup', notes: 'Packed' },
        { name: 'Granulated Sugar', quantity: 0.5, unit: 'cup', notes: '' },
        { name: 'Large Eggs', quantity: 2, unit: 'pieces', notes: 'Room temperature' },
        { name: 'Vanilla Extract', quantity: 2, unit: 'tsp', notes: 'Pure' },
        { name: 'Chocolate Chips', quantity: 2, unit: 'cups', notes: 'Semi-sweet' },
      ],
      instructions: [
        { step: 1, instruction: 'Preheat oven to 375°F (190°C)', duration: 10 },
        { step: 2, instruction: 'Mix flour, baking soda, and salt in a bowl', duration: 2 },
        { step: 3, instruction: 'Cream butter and both sugars until fluffy', duration: 3 },
        { step: 4, instruction: 'Beat in eggs one at a time, then vanilla', duration: 2 },
        { step: 5, instruction: 'Gradually mix in flour mixture', duration: 3 },
        { step: 6, instruction: 'Fold in chocolate chips', duration: 1 },
        { step: 7, instruction: 'Drop rounded tablespoons onto baking sheets', duration: 5 },
        { step: 8, instruction: 'Bake for 9-11 minutes until golden brown', duration: 11 },
        { step: 9, instruction: 'Cool on baking sheet for 2 minutes', duration: 2 },
      ],
      servings: 24,
      prepTime: 15,
      cookTime: 11,
      difficulty: 'EASY',
      tags: ['Dessert', 'Cookies', 'Chocolate'],
      isShared: true,
    },
  ];

  const chef = await prisma.user.findFirst({
    where: { email: 'chef@zintli.app' },
  });

  if (chef) {
    for (const recipeData of sampleRecipes) {
      await prisma.recipe.create({
        data: {
          ...recipeData,
          organizationId: defaultOrg.id,
          locationId: defaultLocation.id,
          createdBy: chef.id,
        },
      });
    }
  }

  console.log('✅ Database seed completed successfully!');
  console.log('\n📋 Demo Accounts Created:');
  console.log('👑 Admin: admin@zintli.app / Admin123!');
  console.log('👨‍💼 Manager: manager@zintli.app / Manager123!');
  console.log('👨‍🍳 Chef: chef@zintli.app / Chef123!');
  console.log('👷 Staff: staff@zintli.app / Staff123!');
  console.log('\n🏢 Organization: Zintli Demo Organization');
  console.log('📍 Location: Main Kitchen');
  console.log('🍳 Sample Recipes: Margherita Pizza, Chocolate Chip Cookies');
}

main()
  .catch((e) => {
    console.error('❌ Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
