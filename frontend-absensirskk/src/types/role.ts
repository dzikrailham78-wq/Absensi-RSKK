export interface JobRole {
  id: string;
  code: string;
  name: string;
  description: string | null;
  shiftCategoryId: string | null;
  createdAt: string;
  updatedAt: string;
}