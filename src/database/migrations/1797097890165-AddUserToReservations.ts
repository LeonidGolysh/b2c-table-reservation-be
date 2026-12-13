import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserToReservations1797097890165 implements MigrationInterface {
  name = 'AddUserToReservations1797097890165';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD "customer_last_name" character varying(50) NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "reservations" ADD "userId" integer`);
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD CONSTRAINT "FK_aa0e1cc2c4f54da32bf8282154c" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP CONSTRAINT "FK_aa0e1cc2c4f54da32bf8282154c"`,
    );
    await queryRunner.query(`ALTER TABLE "reservations" DROP COLUMN "userId"`);
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP COLUMN "customer_last_name"`,
    );
  }
}
