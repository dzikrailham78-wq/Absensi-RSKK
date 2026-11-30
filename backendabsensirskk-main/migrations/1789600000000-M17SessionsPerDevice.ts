import { MigrationInterface, QueryRunner } from "typeorm";

export class M17SessionsPerDevice1789600000000 implements MigrationInterface {
    name = 'M17SessionsPerDevice1789600000000'

    public async up(queryRunner: QueryRunner): Promise<void> {

        await queryRunner.query(`DROP INDEX \`IDX_07650a22e116a8719afd6d4f69\` ON \`sessions\``);

        await queryRunner.query(`CREATE INDEX \`IDX_sessions_employee_id\` ON \`sessions\` (\`employee_id\`)`);


        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_sessions_refresh_token_hash\` ON \`sessions\` (\`refresh_token_hash\`)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_sessions_refresh_token_hash\` ON \`sessions\``);
        await queryRunner.query(`DROP INDEX \`IDX_sessions_employee_id\` ON \`sessions\``);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_07650a22e116a8719afd6d4f69\` ON \`sessions\` (\`employee_id\`)`);
    }
}