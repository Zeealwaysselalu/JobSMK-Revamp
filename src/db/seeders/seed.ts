import seedUsers from './UserSeed.js'
import seedRoles from './RoleSeed.js'
import seedMenus from './MenuSeed.js'
import seedRoleAccesses from './RoleAccessSeed.js'

async function main() {
  await seedRoles()
  await seedMenus()
  await seedUsers()
  await seedRoleAccesses()  
}

main()
