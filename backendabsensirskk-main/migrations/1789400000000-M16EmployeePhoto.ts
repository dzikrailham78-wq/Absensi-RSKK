import { MigrationInterface, QueryRunner } from 'typeorm';

export class M16EmployeePhoto1789400000000 implements MigrationInterface {
  name = 'M16EmployeePhoto1789400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`employees\`
      ADD COLUMN \`photo_url\` varchar(500) NULL AFTER \`department\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`employees\`
      DROP COLUMN \`photo_url\`
    `);
  }
}