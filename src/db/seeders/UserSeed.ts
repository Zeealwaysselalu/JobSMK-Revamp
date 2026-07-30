import prisma from '../client.js'
import bcrypt from 'bcrypt'

async function userSeeder() {
  const defaultPassword = await bcrypt.hash('Secret123#', 10)

  const role = await prisma.role.findFirst({
    where: {
      code: 'ADMIN'
    }
  })

  if (!role) return

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      name: 'Super Admin',
      username: 'admin',
      password: defaultPassword,
      email: 'ajanajnaj@gmail.com',
      role_id: role.id, 
      is_need_reset_password: false
    }
  })

  console.log('User seeding completed 🚀')
}

export default userSeeder
