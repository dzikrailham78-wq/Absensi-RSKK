import { Controller, Get, Post, Patch, Delete, Body, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller(['roles', 'admin/roles'])
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  async findAll() {
    return this.rolesService.findAll();
  }

  @Roles('admin')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Roles('admin')
  @Patch(':code')
  async update(@Param('code') code: string, @Body() dto: UpdateRoleDto) {
    return this.rolesService.update(code, dto);
  }

  @Roles('admin')
  @Delete(':code')
  async remove(@Param('code') code: string) {
    return this.rolesService.remove(code);
  }
}