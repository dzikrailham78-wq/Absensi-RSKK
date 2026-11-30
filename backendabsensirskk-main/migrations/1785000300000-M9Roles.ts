import { MigrationInterface, QueryRunner } from "typeorm";

export class M9Roles1785000300000 implements MigrationInterface {
    name = 'M9Roles1785000300000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`roles\` (\`id\` varchar(50) NOT NULL, \`code\` varchar(50) NOT NULL, \`name\` varchar(100) NOT NULL, \`description\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_roles_code\` (\`code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);

        await queryRunner.query(`INSERT INTO \`roles\` (\`id\`, \`code\`, \`name\`, \`description\`) VALUES ('role-admin', 'admin', 'Administrator', 'Role bawaan sistem dengan akses penuh')`);
        await queryRunner.query(`INSERT INTO \`roles\` (\`id\`, \`code\`, \`name\`, \`description\`) VALUES ('role-employee', 'employee', 'Pegawai', 'Role bawaan sistem untuk pegawai biasa')`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_roles_code\` ON \`roles\``);
        await queryRunner.query(`DROP TABLE \`roles\``);
    }

}

