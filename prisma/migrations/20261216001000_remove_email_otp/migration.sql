-- DropForeignKey
ALTER TABLE "email_otps" DROP CONSTRAINT IF EXISTS "email_otps_user_id_fkey";

-- DropTable
DROP TABLE IF EXISTS "email_otps";

-- DropEnum
DROP TYPE IF EXISTS "OtpPurpose";

-- AlterTable
ALTER TABLE "users" DROP COLUMN IF EXISTS "email_verified_at";
