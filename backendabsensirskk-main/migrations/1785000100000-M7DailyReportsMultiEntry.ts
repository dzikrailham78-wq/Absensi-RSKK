import { MigrationInterface, QueryRunner } from "typeorm";

export class M7DailyReportsMultiEntry1785000100000 implements MigrationInterface {
    name = 'M7DailyReportsMultiEntry1785000100000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ADD \`title\` varchar(255) NOT NULL DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ALTER COLUMN \`title\` DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ADD \`start_time\` time NOT NULL DEFAULT '00:00:00'`);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ALTER COLUMN \`start_time\` DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ADD \`end_time\` time NOT NULL DEFAULT '00:00:00'`);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ALTER COLUMN \`end_time\` DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ADD \`verified\` tinyint NOT NULL DEFAULT 0`);

        await queryRunner.query(`CREATE INDEX \`IDX_daily_reports_employee_date\` ON \`daily_reports\` (\`employee_id\`, \`date\`)`);
        await queryRunner.query(`DROP INDEX \`IDX_5005767f7125d32b4aa59cb1a1\` ON \`daily_reports\``);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_5005767f7125d32b4aa59cb1a1\` ON \`daily_reports\` (\`employee_id\`, \`date\`)`);
        await queryRunner.query(`DROP INDEX \`IDX_daily_reports_employee_date\` ON \`daily_reports\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` DROP COLUMN \`verified\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` DROP COLUMN \`end_time\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` DROP COLUMN \`start_time\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` DROP COLUMN \`title\``);
    }

}
