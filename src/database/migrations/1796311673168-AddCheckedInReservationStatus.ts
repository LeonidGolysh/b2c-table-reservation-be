import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCheckedInReservationStatus1796311673168 implements MigrationInterface {
  name = 'AddCheckedInReservationStatus1796311673168';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."reservations_status_enum" ADD VALUE 'CHK'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."reservations_status_enum_old" AS ENUM('PEN', 'CNF', 'CAN', 'CMP', 'NOS')`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" ALTER COLUMN "status" TYPE "public"."reservations_status_enum_old" USING "status"::"text"::"public"."reservations_status_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."reservations_status_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."reservations_status_enum_old" RENAME TO "reservations_status_enum"`,
    );
  }
}
