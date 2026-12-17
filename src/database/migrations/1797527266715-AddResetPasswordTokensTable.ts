import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddResetPasswordTokensTable1797527266715 implements MigrationInterface {
  name = 'AddResetPasswordTokensTable1797527266715';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "password_reset_tokens" ("id" SERIAL NOT NULL, "token_hash" character varying(64) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "userId" integer NOT NULL, CONSTRAINT "UQ_91185d86d5d7557b19abbb2868b" UNIQUE ("token_hash"), CONSTRAINT "PK_d16bebd73e844c48bca50ff8d3d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_password_reset_tokens_user_id" ON "password_reset_tokens"  ("userId") `,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."emails_type_enum" ADD VALUE 'RPSW'`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "FK_d6a19d4b4f6c62dcd29daa497e2" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "password_reset_tokens" DROP CONSTRAINT "FK_d6a19d4b4f6c62dcd29daa497e2"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."emails_type_enum_old" AS ENUM('PAYC', 'PAYR', 'RSRV')`,
    );
    await queryRunner.query(
      `ALTER TABLE "emails" ALTER COLUMN "type" TYPE "public"."emails_type_enum_old" USING "type"::"text"::"public"."emails_type_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."emails_type_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."emails_type_enum_old" RENAME TO "emails_type_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_password_reset_tokens_user_id"`,
    );
    await queryRunner.query(`DROP TABLE "password_reset_tokens"`);
  }
}
