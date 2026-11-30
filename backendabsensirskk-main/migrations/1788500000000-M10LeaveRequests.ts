import { MigrationInterface, QueryRunner } from 'typeorm';

export class M10LeaveRequests1788500000000 implements MigrationInterface {
  name = 'M10LeaveRequests1788500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`leave_requests\` (
        \`id\`               bigint UNSIGNED NOT NULL AUTO_INCREMENT,
        \`nip\`              varchar(30) NOT NULL,
        \`employee_name\`    varchar(255) NOT NULL,
        \`type\`             varchar(50) NOT NULL,
        \`start_date\`       date NOT NULL,
        \`end_date\`         date NOT NULL,
        \`reason\`           text NOT NULL,
        \`attachment_url\`   varchar(1000) NULL,
        \`status\`           enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
        \`rejection_reason\` varchar(500) NULL,
        \`created_at\`       datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\`       datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`IDX_leave_requests_nip\` (\`nip\`),
        INDEX \`IDX_leave_requests_status\` (\`status\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`leave_requests\``);
  }
}
