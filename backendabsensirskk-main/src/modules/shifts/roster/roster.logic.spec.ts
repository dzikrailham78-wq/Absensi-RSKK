import {
  daysBetweenInclusive,
  enumerateBusinessDays,
  validateAssignmentItem,
} from './roster.logic';

describe('roster.logic', () => {
  describe('validateAssignmentItem', () => {
    const activeEmployee = { active: true, categoryId: '1' };
    const activeTemplate = { active: true, categoryId: '1' };

    it('accepts a matching, active employee + template', () => {
      expect(
        validateAssignmentItem({
          employee: activeEmployee,
          template: activeTemplate,
        }),
      ).toBeNull();
    });

    it('rejects when employee does not exist', () => {
      expect(
        validateAssignmentItem({ employee: null, template: activeTemplate }),
      ).toBe('Employee tidak ditemukan');
    });

    it('rejects when employee is inactive', () => {
      expect(
        validateAssignmentItem({
          employee: { ...activeEmployee, active: false },
          template: activeTemplate,
        }),
      ).toBe('Employee tidak aktif');
    });

    it('rejects when template does not exist', () => {
      expect(
        validateAssignmentItem({ employee: activeEmployee, template: null }),
      ).toBe('Shift template tidak ditemukan');
    });

    it('rejects when template is inactive', () => {
      expect(
        validateAssignmentItem({
          employee: activeEmployee,
          template: { ...activeTemplate, active: false },
        }),
      ).toBe('Shift template tidak aktif');
    });

    it('rejects when employee has no category assigned', () => {
      expect(
        validateAssignmentItem({
          employee: { ...activeEmployee, categoryId: null },
          template: activeTemplate,
        }),
      ).toBe('Employee belum di-assign ke kategori manapun');
    });

    it('rejects when template category does not match employee category', () => {
      expect(
        validateAssignmentItem({
          employee: activeEmployee,
          template: { ...activeTemplate, categoryId: '2' },
        }),
      ).toBe('Template bukan dari kategori employee ini');
    });
  });

  describe('daysBetweenInclusive', () => {
    it('counts a single day as 1', () => {
      expect(daysBetweenInclusive('2026-08-01', '2026-08-01')).toBe(1);
    });

    it('counts a week as 7', () => {
      expect(daysBetweenInclusive('2026-08-01', '2026-08-07')).toBe(7);
    });
  });

  describe('enumerateBusinessDays', () => {
    it('excludes Saturday and Sunday', () => {
      const days = enumerateBusinessDays('2026-07-20', '2026-07-26');
      expect(days).toEqual([
        '2026-07-20',
        '2026-07-21',
        '2026-07-22',
        '2026-07-23',
        '2026-07-24',
      ]);
    });

    it('returns empty when the whole range is a single weekend', () => {
      expect(enumerateBusinessDays('2026-07-25', '2026-07-26')).toEqual([]);
    });

    it('handles a single weekday', () => {
      expect(enumerateBusinessDays('2026-07-20', '2026-07-20')).toEqual([
        '2026-07-20',
      ]);
    });
  });
});
