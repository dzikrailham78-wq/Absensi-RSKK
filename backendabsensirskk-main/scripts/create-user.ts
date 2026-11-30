import { config } from 'dotenv';
import dataSource from '../src/config/typeorm.config';
import {
  Employee,
  EmployeeRole,
} from '../src/modules/employees/entities/employee.entity';
import { hashPassword } from '../src/modules/auth/password.util';

config();

const VALID_ROLES: EmployeeRole[] = ['employee', 'admin', 'unit_head'];

interface CliArgs {
  nip: string;
  name: string;
  password: string;
  role: EmployeeRole;
}

function parseArgs(argv: string[]): CliArgs {
  const flags = new Map<string, string>();
  for (const arg of argv) {
    const match = /^--([a-zA-Z]+)=(.*)$/.exec(arg);
    if (!match) {
      throw new Error(`Argumen tidak dikenali: ${arg}`);
    }
    flags.set(match[1], match[2]);
  }

  const nip = flags.get('nip');
  const name = flags.get('name');
  const password = flags.get('password');
  const role = flags.get('role');

  if (!nip || !name || !password || !role) {
    throw new Error(
      'Wajib isi: --nip=<nip> --name="<nama>" --password=<pwd> --role=<employee|admin|unit_head>',
    );
  }
  if (password.length < 8) {
    throw new Error('Password minimal 8 karakter');
  }
  if (!VALID_ROLES.includes(role as EmployeeRole)) {
    throw new Error(
      `Role tidak valid: ${role}. Pilihan: ${VALID_ROLES.join(', ')}`,
    );
  }

  return { nip, name, password, role: role as EmployeeRole };
}

async function createUser() {
  const args = parseArgs(process.argv.slice(2));

  await dataSource.initialize();
  const employeeRepository = dataSource.getRepository(Employee);

  const existing = await employeeRepository.findOne({
    where: { nip: args.nip },
  });
  if (existing) {
    await dataSource.destroy();
    throw new Error(`NIP ${args.nip} sudah terdaftar`);
  }

  const passwordHash = await hashPassword(args.password);
  await employeeRepository.insert({
    nip: args.nip,
    name: args.name,
    passwordHash,
    role: args.role,
    active: true,
  });

  await dataSource.destroy();
  console.log(`User dibuat: nip=${args.nip} role=${args.role}`);
}

createUser().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
