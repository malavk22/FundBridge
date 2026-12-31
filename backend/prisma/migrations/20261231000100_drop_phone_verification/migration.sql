-- Phone verification was dropped (docs/06-security.md): no phone OTP and no phone_verified_at.
-- The "phone" column stays: it is only a contact number.
DELETE FROM "otp_codes" WHERE "purpose" = 'PHONE_VERIFY';

ALTER TABLE "users" DROP COLUMN "phone_verified_at";

-- An enum value cannot be removed, so the type is created again without it
ALTER TYPE "otp_purpose" RENAME TO "otp_purpose_old";
CREATE TYPE "otp_purpose" AS ENUM ('EMAIL_VERIFY', 'LOGIN');
ALTER TABLE "otp_codes" ALTER COLUMN "purpose" TYPE "otp_purpose" USING ("purpose"::text::"otp_purpose");
DROP TYPE "otp_purpose_old";
