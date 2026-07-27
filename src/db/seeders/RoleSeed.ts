import prisma from '../client.js'

async function roleSeeder() {
  await prisma.role.upsert({
    where: { code: 'ADMIN' },
    update: {},
    create: {
      name: 'Administrator',
      code: 'ADMIN',
      status: 'active'
    }
  })

  console.log('Role Admin seeding completed 🚀')
}

export default roleSeeder
