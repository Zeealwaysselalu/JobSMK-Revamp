import prisma from '../client.js'

async function menuSeeder() {
  const now = new Date()

  console.log('Start seedeing role accesses...')

  const roles: any[] = await prisma.$queryRaw`SELECT id, code FROM roles`

  const roleMap: Record<string, string> = {}
  roles.forEach((r: any) => (roleMap[r.code] = r.id))

  const menus: any[] = await prisma.$queryRaw`SELECT id, code FROM menus`

  const menuMap: Record<string, string> = {}
  menus.forEach((m: any) => (menuMap[m.code] = m.id))

  const entries: any[] = []

  const addAccess = (
    roleCode: string,
    menuCodes: string[],
    permissions: any = {}
  ) => {
    const roleId = roleMap[roleCode]
    if (!roleId) return

    menuCodes.forEach((mCode: string) => {
      if (menuMap[mCode]) {
        entries.push({
          role_id: roleId,
          menu_code: mCode,
          index: permissions.index ?? true,
          view: permissions.view ?? true,
          insert: permissions.insert ?? true,
          update: permissions.update ?? true,
          delete: permissions.delete ?? true,
          created_at: now,
          updated_at: now
        })
      }
    })
  }

  const allMenuCodes = menus.map((m: any) => m.code)
  addAccess('ADMIN', allMenuCodes)

  await prisma.role_Accesses.createMany({
    data: entries,
    skipDuplicates: true
  })

  console.log('Menu seeding completed 🚀')
}

export default menuSeeder
