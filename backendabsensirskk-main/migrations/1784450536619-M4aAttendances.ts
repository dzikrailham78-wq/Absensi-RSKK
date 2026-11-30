import { MigrationInterface, QueryRunner } from "typeorm";

export class M4aAttendances1784450536619 implements MigrationInterface {
    name = 'M4aAttendances1784450536619'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`attendances\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`employee_id\` bigint UNSIGNED NOT NULL, \`employee_shift_id\` bigint UNSIGNED NOT NULL, \`type\` enum ('in', 'out') NOT NULL, \`server_time\` datetime(3) NOT NULL, \`client_time\` datetime(3) NOT NULL, \`latitude\` decimal(10,7) NOT NULL, \`longitude\` decimal(10,7) NOT NULL, \`accuracy_m\` float NOT NULL, \`distance_m\` float NOT NULL, \`status\` enum ('ontime', 'late', 'early_leave', 'outside_with_note', 'incomplete') NOT NULL, \`note\` varchar(500) NULL, \`integrity_flags\` json NULL, \`photo_url\` varchar(500) NOT NULL, \`synced_offline\` tinyint NOT NULL DEFAULT 0, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_6680376ac56ab9b6f70d8441c4\` (\`employee_id\`, \`server_time\`), UNIQUE INDEX \`IDX_cc5b745160332d3849890a30ca\` (\`employee_shift_id\`, \`type\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`attendances\` ADD CONSTRAINT \`FK_43dca8b4751d7449a38b583991c\` FOREIGN KEY (\`employee_id\`) REFERENCES \`employees\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`attendances\` ADD CONSTRAINT \`FK_a2ead56081281ad43b402e1f6ff\` FOREIGN KEY (\`employee_shift_id\`) REFERENCES \`employee_shifts\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`attendances\` DROP FOREIGN KEY \`FK_a2ead56081281ad43b402e1f6ff\``);
        await queryRunner.query(`ALTER TABLE \`attendances\` DROP FOREIGN KEY \`FK_43dca8b4751d7449a38b583991c\``);
        await queryRunner.query(`DROP INDEX \`IDX_cc5b745160332d3849890a30ca\` ON \`attendances\``);
        await queryRunner.query(`DROP INDEX \`IDX_6680376ac56ab9b6f70d8441c4\` ON \`attendances\``);
        await queryRunner.query(`DROP TABLE \`attendances\``);
    }

}
