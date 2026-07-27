import prisma from '../client.js'

async function menuSeeder() {
  const now = new Date()

  console.log('Start seedeing menu...')

  const menus = [
    {
      code: 'DASHBOARD',
      name: 'Dashboard',
      path: 'dashboard',
      sequence: 1,
      parent_code: null,
      created_at: now,
      updated_at: now
    }
  ]

  for (const menu of menus) {
    await prisma.menu.upsert({
      where: { code: menu.code },
      update: menu,
      create: menu
    })
  }

  console.log('Menu seeding completed 🚀')
}

export default menuSeeder
