/*
  Warnings:

  - You are about to drop the column `crated_at` on the `role_accesses` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[code]` on the table `roles` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `updated_at` to the `users` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "role_accesses_role_id_key";

-- AlterTable
ALTER TABLE "menus" ALTER COLUMN "parent_code" DROP NOT NULL;

-- AlterTable
ALTER TABLE "role_accesses" DROP COLUMN "crated_at",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;

-- DropEnum
DROP TYPE "User_Role";

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- AddForeignKey
ALTER TABLE "role_accesses" ADD CONSTRAINT "role_accesses_menu_code_fkey" FOREIGN KEY ("menu_code") REFERENCES "menus"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
