import { MigrationInterface, QueryRunner } from 'typeorm';

export class M13RoleShiftCategory1789100000000
  implements MigrationInterface
{
  name = 'M13RoleShiftCategory1789100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {

    await queryRunner.query(`
      ALTER TABLE \`roles\`
      ADD COLUMN \`shift_category_id\` BIGINT UNSIGNED NULL AFTER \`description\`,
      ADD CONSTRAINT \`fk_roles_shift_category\`
        FOREIGN KEY (\`shift_category_id\`) REFERENCES \`shift_categories\`(\`id\`)
        ON DELETE SET NULL
    `);


    await queryRunner.query(`
      ALTER TABLE \`employees\`
      ADD COLUMN \`job_role_id\` VARCHAR(50) NULL AFTER \`position\`,
      ADD CONSTRAINT \`fk_employees_job_role\`
        FOREIGN KEY (\`job_role_id\`) REFERENCES \`roles\`(\`id\`)
        ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`employees\`
      DROP FOREIGN KEY \`fk_employees_job_role\`,
      DROP COLUMN \`job_role_id\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`roles\`
      DROP FOREIGN KEY \`fk_roles_shift_category\`,
      DROP COLUMN \`shift_category_id\`
    `);
  }
}