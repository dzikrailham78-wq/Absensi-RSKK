export const GENERATE_MAX_RANGE_DAYS = 62;
export const ME_SHIFTS_MAX_RANGE_DAYS = 31;

export interface AssignmentCandidate {
  employee: { active: boolean; categoryId: string | null } | null;
  template: { active: boolean; categoryId: string } | null;
}

export function validateAssignmentItem({
  employee,
  template,
}: AssignmentCandidate): string | null {
  if (!employee) {
    return 'Employee tidak ditemukan';
  }
  if (!employee.active) {
    return 'Employee tidak aktif';
  }
  if (!template) {
    return 'Shift template tidak ditemukan';
  }
  if (!template.active) {
    return 'Shift template tidak aktif';
  }
  if (!employee.categoryId) {
    return 'Employee belum di-assign ke kategori manapun';
  }
  if (employee.categoryId !== template.categoryId) {
    return 'Template bukan dari kategori employee ini';
  }
  return null;
}
export function daysBetweenInclusive(from: string, to: string): number {
  const fromDate = new Date(`${from}T00:00:00Z`);
  const toDate = new Date(`${to}T00:00:00Z`);
  return (
    Math.round(
      (toDate.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000),
    ) + 1
  );
}

function isWeekend(dateStr: string): boolean {
  const day = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

export function enumerateBusinessDays(from: string, to: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cursor.getTime() <= end.getTime()) {
    const iso = cursor.toISOString().slice(0, 10);
    if (!isWeekend(iso)) {
      dates.push(iso);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}
