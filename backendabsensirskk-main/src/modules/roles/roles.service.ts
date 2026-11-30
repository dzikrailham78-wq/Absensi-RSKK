import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './entities/role.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
  ) {}

  async findAll(): Promise<Role[]> {
    return this.roleRepository.find({ order: { createdAt: 'ASC' } });
  }

  async findOneByCode(code: string): Promise<Role> {
    const cleanCode = code.toLowerCase().trim();
    const role = await this.roleRepository.findOne({ 
      where: [{ code: cleanCode }, { id: cleanCode }, { id: `role-${cleanCode}` }] 
    });
    if (!role) throw new NotFoundException(`Role ${code} tidak ditemukan`);
    return role;
  }

  async create(dto: CreateRoleDto): Promise<Role> {
    const cleanCode = dto.code.toLowerCase().trim().replace(/\s+/g, '_');
    const existing = await this.roleRepository.findOne({ 
      where: [{ code: cleanCode }, { id: `role-${cleanCode}` }] 
    });
    if (existing) {
      throw new ConflictException(`Role dengan kode '${cleanCode}' sudah terdaftar.`);
    }

    const role = this.roleRepository.create({
      id: `role-${cleanCode}`,
      code: cleanCode,
      name: dto.name.trim(),
      description: dto.description || dto.name.trim(),
      shiftCategoryId: dto.shiftCategoryId || null,
    });
    return this.roleRepository.save(role);
  }

  async update(code: string, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOneByCode(code);
    if (dto.name) role.name = dto.name.trim();
    if (dto.description !== undefined) role.description = dto.description?.trim() || null;
    if (dto.shiftCategoryId !== undefined) role.shiftCategoryId = dto.shiftCategoryId || null;
    return this.roleRepository.save(role);
  }

  async remove(codeOrId: string): Promise<{ success: boolean }> {
    const clean = codeOrId.toLowerCase().trim();
    const protectedRoles = ['admin', 'role-admin', 'employee', 'role-employee'];
    if (protectedRoles.includes(clean)) {
      throw new ConflictException('Role bawaan sistem (admin/employee) tidak boleh dihapus.');
    }
    const role = await this.roleRepository.findOne({
      where: [{ code: clean }, { id: clean }, { id: `role-${clean}` }]
    });
    if (role) {
      await this.roleRepository.remove(role);
    }
    return { success: true };
  }
}
