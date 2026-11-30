import { MigrationInterface, QueryRunner } from "typeorm";

export class M8DailyReportsColumnOrder1785000200000 implements MigrationInterface {
    name = 'M8DailyReportsColumnOrder1785000200000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`title\` varchar(255) NOT NULL AFTER \`date\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`start_time\` time NOT NULL AFTER \`photos\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`end_time\` time NOT NULL AFTER \`start_time\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`verified\` tinyint NOT NULL DEFAULT 0 AFTER \`updated_at\``);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`title\` varchar(255) NOT NULL AFTER \`updated_at\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`start_time\` time NOT NULL AFTER \`title\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`end_time\` time NOT NULL AFTER \`start_time\``);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` MODIFY COLUMN \`verified\` tinyint NOT NULL DEFAULT 0 AFTER \`end_time\``);
    }

}
