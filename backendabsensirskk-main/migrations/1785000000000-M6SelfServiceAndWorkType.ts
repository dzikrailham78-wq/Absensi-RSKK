import { MigrationInterface, QueryRunner } from "typeorm";

export class M6SelfServiceAndWorkType1785000000000 implements MigrationInterface {
    name = 'M6SelfServiceAndWorkType1785000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`employees\` ADD \`position\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`attendances\` ADD \`work_type\` enum ('wfo', 'dinas_luar', 'wfh') NOT NULL DEFAULT 'wfo'`);
        await queryRunner.query(`ALTER TABLE \`attendances\` ALTER COLUMN \`work_type\` DROP DEFAULT`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`attendances\` DROP COLUMN \`work_type\``);
        await queryRunner.query(`ALTER TABLE \`employees\` DROP COLUMN \`position\``);
    }

}
