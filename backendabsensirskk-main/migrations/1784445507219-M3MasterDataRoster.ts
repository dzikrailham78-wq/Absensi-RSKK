import { MigrationInterface, QueryRunner } from "typeorm";

export class M3MasterDataRoster1784445507219 implements MigrationInterface {
    name = 'M3MasterDataRoster1784445507219'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`work_locations\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`latitude\` decimal(10,7) NOT NULL, \`longitude\` decimal(10,7) NOT NULL, \`radius_m\` smallint NOT NULL DEFAULT '100', \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`shift_categories\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`name\` varchar(50) NOT NULL, \`scheduling_mode\` enum ('fixed', 'rostered') NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_71e411791b52f319008e81faf5\` (\`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`shift_templates\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`category_id\` bigint UNSIGNED NOT NULL, \`name\` varchar(255) NOT NULL, \`start_time\` time NOT NULL, \`end_time\` time NOT NULL, \`tolerance_in_min\` smallint NOT NULL DEFAULT '0', \`crosses_midnight\` tinyint NOT NULL DEFAULT 0, \`active\` tinyint NOT NULL DEFAULT 1, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`employee_shifts\` (\`id\` bigint UNSIGNED NOT NULL AUTO_INCREMENT, \`employee_id\` bigint UNSIGNED NOT NULL, \`template_id\` bigint UNSIGNED NOT NULL, \`date\` date NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_e48db351446289dfdd5b277fdc\` (\`date\`), UNIQUE INDEX \`IDX_dd1a6ec8a1d50425fed3619faa\` (\`employee_id\`, \`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`employees\` ADD CONSTRAINT \`FK_e3889d87c0bfe311af8748cf08e\` FOREIGN KEY (\`category_id\`) REFERENCES \`shift_categories\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`employees\` ADD CONSTRAINT \`FK_d7dc7ee3bdb6fed2d2c95a59a4f\` FOREIGN KEY (\`work_location_id\`) REFERENCES \`work_locations\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`shift_templates\` ADD CONSTRAINT \`FK_da605024e34ad8eb35437a9e36e\` FOREIGN KEY (\`category_id\`) REFERENCES \`shift_categories\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`employee_shifts\` ADD CONSTRAINT \`FK_6724eec1f7473e66ce69e7d0bc0\` FOREIGN KEY (\`employee_id\`) REFERENCES \`employees\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`employee_shifts\` ADD CONSTRAINT \`FK_dde9030084df5c9ba61428d37d2\` FOREIGN KEY (\`template_id\`) REFERENCES \`shift_templates\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`employee_shifts\` DROP FOREIGN KEY \`FK_dde9030084df5c9ba61428d37d2\``);
        await queryRunner.query(`ALTER TABLE \`employee_shifts\` DROP FOREIGN KEY \`FK_6724eec1f7473e66ce69e7d0bc0\``);
        await queryRunner.query(`ALTER TABLE \`shift_templates\` DROP FOREIGN KEY \`FK_da605024e34ad8eb35437a9e36e\``);
        await queryRunner.query(`ALTER TABLE \`employees\` DROP FOREIGN KEY \`FK_d7dc7ee3bdb6fed2d2c95a59a4f\``);
        await queryRunner.query(`ALTER TABLE \`employees\` DROP FOREIGN KEY \`FK_e3889d87c0bfe311af8748cf08e\``);
        await queryRunner.query(`DROP INDEX \`IDX_dd1a6ec8a1d50425fed3619faa\` ON \`employee_shifts\``);
        await queryRunner.query(`DROP INDEX \`IDX_e48db351446289dfdd5b277fdc\` ON \`employee_shifts\``);
        await queryRunner.query(`DROP TABLE \`employee_shifts\``);
        await queryRunner.query(`DROP TABLE \`shift_templates\``);
        await queryRunner.query(`DROP INDEX \`IDX_71e411791b52f319008e81faf5\` ON \`shift_categories\``);
        await queryRunner.query(`DROP TABLE \`shift_categories\``);
        await queryRunner.query(`DROP TABLE \`work_locations\``);
    }

}
