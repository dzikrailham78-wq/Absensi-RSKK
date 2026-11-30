import { MigrationInterface, QueryRunner } from 'typeorm';

export class M15ShiftWorkDays1789300000000 implements MigrationInterface {
  name = 'M15ShiftWorkDays1789300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`shift_templates\`
      ADD COLUMN \`work_days\` VARCHAR(20) NOT NULL DEFAULT '1,2,3,4,5,6,7' AFTER \`crosses_midnight\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`shift_templates\`
      DROP COLUMN \`work_days\`
    `);
  }
}