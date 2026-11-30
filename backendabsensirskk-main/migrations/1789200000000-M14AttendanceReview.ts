import { MigrationInterface, QueryRunner } from 'typeorm';

export class M14AttendanceReview1789200000000
  implements MigrationInterface
{
  name = 'M14AttendanceReview1789200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`attendances\`
      ADD COLUMN \`review_status\` ENUM('valid', 'suspicious') NULL AFTER \`integrity_flags\`,
      ADD COLUMN \`reviewed_by\` BIGINT UNSIGNED NULL AFTER \`review_status\`,
      ADD COLUMN \`reviewed_at\` DATETIME(3) NULL AFTER \`reviewed_by\`,
      ADD CONSTRAINT \`fk_attendances_reviewed_by\`
        FOREIGN KEY (\`reviewed_by\`) REFERENCES \`employees\`(\`id\`)
        ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`attendances\`
      DROP FOREIGN KEY \`fk_attendances_reviewed_by\`,
      DROP COLUMN \`review_status\`,
      DROP COLUMN \`reviewed_by\`,
      DROP COLUMN \`reviewed_at\`
    `);
  }
}