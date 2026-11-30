import { MigrationInterface, QueryRunner } from "typeorm";

export class M2Auth1784442738056 implements MigrationInterface {
    name = 'M2Auth1784442738056'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`employees\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`nip\` varchar(30) NOT NULL, \`name\` varchar(255) NOT NULL, \`password_hash\` varchar(255) NOT NULL, \`category_id\` bigint UNSIGNED NULL, \`work_location_id\` bigint UNSIGNED NULL, \`role\` enum ('employee', 'admin', 'unit_head') NOT NULL DEFAULT 'employee', \`fcm_token\` varchar(255) NULL, \`active\` tinyint NOT NULL DEFAULT 1, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_6c89fe49f2d13f97c43774b25e\` (\`nip\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`sessions\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`employee_id\` bigint UNSIGNED NOT NULL, \`refresh_token_hash\` char(64) NOT NULL, \`device_info\` varchar(255) NULL, \`ip\` varchar(45) NULL, \`expires_at\` datetime NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_07650a22e116a8719afd6d4f69\` (\`employee_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`login_attempts\` (\`nip\` varchar(30) NOT NULL, \`failed_count\` smallint NOT NULL DEFAULT '0', \`locked_until\` datetime NULL, \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`nip\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`audit_logs\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`actor_id\` bigint UNSIGNED NULL, \`action\` varchar(50) NOT NULL, \`entity\` varchar(50) NOT NULL, \`entity_id\` bigint UNSIGNED NULL, \`before\` json NULL, \`after\` json NULL, \`ip\` varchar(45) NULL, \`at\` datetime(3) NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE \`audit_logs\``);
        await queryRunner.query(`DROP TABLE \`login_attempts\``);
        await queryRunner.query(`DROP INDEX \`IDX_07650a22e116a8719afd6d4f69\` ON \`sessions\``);
        await queryRunner.query(`DROP TABLE \`sessions\``);
        await queryRunner.query(`DROP INDEX \`IDX_6c89fe49f2d13f97c43774b25e\` ON \`employees\``);
        await queryRunner.query(`DROP TABLE \`employees\``);
    }

}
