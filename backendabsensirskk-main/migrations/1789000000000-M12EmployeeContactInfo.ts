import { MigrationInterface, QueryRunner } from 'typeorm';

export class M12EmployeeContactInfo1789000000000
  implements MigrationInterface
{
  name = 'M12EmployeeContactInfo1789000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`employees\`
      ADD COLUMN \`email\` varchar(255) NULL AFTER \`position\`,
      ADD COLUMN \`phone\` varchar(50) NULL AFTER \`email\`,
      ADD COLUMN \`department\` varchar(255) NULL AFTER \`phone\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`employees\`
      DROP COLUMN \`department\`,
      DROP COLUMN \`phone\`,
      DROP COLUMN \`email\`
    `);
  }
}
