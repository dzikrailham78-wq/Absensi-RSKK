import { MigrationInterface, QueryRunner } from 'typeorm';

export class M11DailyReportsRejection1788507000000 implements MigrationInterface {
  name = 'M11DailyReportsRejection1788507000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`daily_reports\`
      ADD COLUMN \`status\` enum('PENDING','VERIFIED','REJECTED') NOT NULL DEFAULT 'PENDING' AFTER \`verified\`,
      ADD COLUMN \`rejection_reason\` varchar(500) NULL AFTER \`status\`
    `);


    await queryRunner.query(
      `UPDATE \`daily_reports\` SET \`status\` = 'VERIFIED' WHERE \`verified\` = 1`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`daily_reports\`
      DROP COLUMN \`rejection_reason\`,
      DROP COLUMN \`status\`
    `);
  }
}
