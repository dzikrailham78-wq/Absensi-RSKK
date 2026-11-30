import { MigrationInterface, QueryRunner } from "typeorm";

export class M5DailyReports1784454150703 implements MigrationInterface {
    name = 'M5DailyReports1784454150703'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`reminder_logs\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`employee_id\` bigint UNSIGNED NOT NULL, \`date\` date NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_7608145b111d6197f22334b396\` (\`employee_id\`, \`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`daily_reports\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`employee_id\` bigint UNSIGNED NOT NULL, \`date\` date NOT NULL, \`content\` text NOT NULL, \`photos\` json NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_271ec7d8447773b152d5dbeb23\` (\`date\`), UNIQUE INDEX \`IDX_5005767f7125d32b4aa59cb1a1\` (\`employee_id\`, \`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`reminder_logs\` ADD CONSTRAINT \`FK_00648dca58e8bcd882ea5b3cab4\` FOREIGN KEY (\`employee_id\`) REFERENCES \`employees\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`daily_reports\` ADD CONSTRAINT \`FK_a1ba39d89047938ea6c402ffcdf\` FOREIGN KEY (\`employee_id\`) REFERENCES \`employees\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`daily_reports\` DROP FOREIGN KEY \`FK_a1ba39d89047938ea6c402ffcdf\``);
        await queryRunner.query(`ALTER TABLE \`reminder_logs\` DROP FOREIGN KEY \`FK_00648dca58e8bcd882ea5b3cab4\``);
        await queryRunner.query(`DROP INDEX \`IDX_5005767f7125d32b4aa59cb1a1\` ON \`daily_reports\``);
        await queryRunner.query(`DROP INDEX \`IDX_271ec7d8447773b152d5dbeb23\` ON \`daily_reports\``);
        await queryRunner.query(`DROP TABLE \`daily_reports\``);
        await queryRunner.query(`DROP INDEX \`IDX_7608145b111d6197f22334b396\` ON \`reminder_logs\``);
        await queryRunner.query(`DROP TABLE \`reminder_logs\``);
    }

}
