import { config } from 'dotenv';
import dataSource from '../config/typeorm.config';
import { Employee } from '../modules/employees/entities/employee.entity';
import { ShiftCategory } from '../modules/shifts/entities/shift-category.entity';
import { ShiftTemplate } from '../modules/shifts/entities/shift-template.entity';
import { WorkLocation } from '../modules/shifts/entities/work-location.entity';
import { EmployeeShift } from '../modules/shifts/entities/employee-shift.entity';
import { hashPassword } from '../modules/auth/password.util';
import { getJakartaDateString } from '../common/utils/jakarta-time';

config();

async function seedCategory(
  repo: ReturnType<typeof dataSource.getRepository<ShiftCategory>>,
  name: string,
  schedulingMode: ShiftCategory['schedulingMode'],
): Promise<ShiftCategory> {
  const existing = await repo.findOne({ where: { name } });
  if (existing) {
    console.log(`Skip category ${name}, already exists`);
    return existing;
  }
  const saved = await repo.save(repo.create({ name, schedulingMode }));
  console.log(`Seeded category ${name} (${schedulingMode})`);
  return saved;
}

async function seedTemplate(
  repo: ReturnType<typeof dataSource.getRepository<ShiftTemplate>>,
  data: Pick<
    ShiftTemplate,
    'categoryId' | 'name' | 'startTime' | 'endTime' | 'toleranceInMin'
  >,
): Promise<ShiftTemplate> {
  const existing = await repo.findOne({
    where: { categoryId: data.categoryId, name: data.name },
  });
  if (existing) {
    console.log(`Skip template ${data.name}, already exists`);
    return existing;
  }
  const saved = await repo.save(
    repo.create({ ...data, crossesMidnight: false, active: true }),
  );
  console.log(`Seeded template ${data.name}`);
  return saved;
}

async function seed() {
  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedPassword) {
    throw new Error('SEED_PASSWORD env is required to run the seed script');
  }

  await dataSource.initialize();
  const employeeRepository = dataSource.getRepository(Employee);
  const categoryRepository = dataSource.getRepository(ShiftCategory);
  const templateRepository = dataSource.getRepository(ShiftTemplate);
  const locationRepository = dataSource.getRepository(WorkLocation);
  const employeeShiftRepository = dataSource.getRepository(EmployeeShift);
  const passwordHash = await hashPassword(seedPassword);

  const seedEmployees: Array<Pick<Employee, 'nip' | 'name' | 'role'>> = [
    { nip: 'ADM0001', name: 'Admin Seed', role: 'admin' },
    { nip: 'EMP0001', name: 'Employee Seed', role: 'employee' },
  ];

  for (const data of seedEmployees) {
    const existing = await employeeRepository.findOne({
      where: { nip: data.nip },
    });
    if (existing) {
      console.log(`Skip ${data.nip}, already exists`);
      continue;
    }
    await employeeRepository.insert({ ...data, passwordHash, active: true });
    console.log(`Seeded ${data.nip} (${data.role})`);
  }

  const officeCategory = await seedCategory(
    categoryRepository,
    'Office',
    'fixed',
  );
  const shiftCategory = await seedCategory(
    categoryRepository,
    'Shift',
    'rostered',
  );

  const officeTemplate = await seedTemplate(templateRepository, {
    categoryId: officeCategory.id,
    name: 'Office 08:00-16:00',
    startTime: '08:00:00',
    endTime: '16:00:00',
    toleranceInMin: 15,
  });
  await seedTemplate(templateRepository, {
    categoryId: shiftCategory.id,
    name: 'Shift Pagi',
    startTime: '05:00:00',
    endTime: '13:00:00',
    toleranceInMin: 0,
  });
  await seedTemplate(templateRepository, {
    categoryId: shiftCategory.id,
    name: 'Shift Siang',
    startTime: '12:00:00',
    endTime: '20:00:00',
    toleranceInMin: 0,
  });

  let location = await locationRepository.findOne({
    where: { name: 'Kantor Pusat' },
  });
  if (!location) {
    location = await locationRepository.save(
      locationRepository.create({
        name: 'Kantor Pusat',
        latitude: -6.2,
        longitude: 106.816667,
        radiusMeters: 100,
      }),
    );
    console.log('Seeded work location Kantor Pusat');
  } else {
    console.log('Skip work location Kantor Pusat, already exists');
  }

  const empEmployee = await employeeRepository.findOne({
    where: { nip: 'EMP0001' },
  });
  if (empEmployee && (!empEmployee.categoryId || !empEmployee.workLocationId)) {
    empEmployee.categoryId = officeCategory.id;
    empEmployee.workLocationId = String(location.id);
    await employeeRepository.save(empEmployee);
    console.log('Assigned EMP0001 to Office category + Kantor Pusat');
  }

  if (empEmployee) {
    const today = getJakartaDateString(new Date());
    const existingShift = await employeeShiftRepository.findOne({
      where: { employeeId: empEmployee.id, date: today },
    });
    if (!existingShift) {
      await employeeShiftRepository.save(
        employeeShiftRepository.create({
          employeeId: empEmployee.id,
          templateId: officeTemplate.id,
          date: today,
        }),
      );
      console.log(`Seeded today's (${today}) roster for EMP0001`);
    } else {
      console.log(`Skip roster for EMP0001 ${today}, already exists`);
    }
  }

  await dataSource.destroy();
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
