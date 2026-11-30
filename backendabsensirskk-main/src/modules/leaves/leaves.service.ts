import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeaveRequest, LeaveStatus } from './entities/leave-request.entity';
import { Employee } from '../employees/entities/employee.entity';
import { CreateLeaveDto } from './dto/create-leave.dto';
import { STORAGE_PORT, StoragePort } from '../storage/storage-port.interface';
import {
  detectAttachmentMimeFromMagicBytes,
  MAX_UPLOAD_BYTES,
  reencodeImage,
} from '../storage/image-processing.util';

export interface LeaveActionResult {
  statusCode: number;
  message: string;
  data: LeaveRequest;
}

@Injectable()
export class LeavesService {
  constructor(
    @InjectRepository(LeaveRequest)
    private readonly leaveRepo: Repository<LeaveRequest>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @Inject(STORAGE_PORT)
    private readonly storagePort: StoragePort,
  ) {}

  async findAll(nip?: string): Promise<LeaveRequest[]> {
    const where = nip ? { nip } : {};
    return this.leaveRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async findMine(employeeId: string): Promise<LeaveRequest[]> {
    const employee = await this.employeeRepo.findOne({
      where: { id: employeeId },
    });
    if (!employee) return [];
    return this.leaveRepo.find({
      where: { nip: employee.nip },
      order: { createdAt: 'DESC' },
    });
  }

  async create(
    employeeId: string,
    dto: CreateLeaveDto,
    attachment?: Express.Multer.File,
  ): Promise<LeaveActionResult> {
    const employee = await this.employeeRepo.findOne({
      where: { id: employeeId },
    });
    if (!employee) {
      throw new NotFoundException('Employee tidak ditemukan');
    }

    let attachmentUrl = dto.attachmentUrl ?? null;
    if (attachment && attachment.buffer) {
      if (attachment.buffer.length > MAX_UPLOAD_BYTES) {
        throw new BadRequestException('Ukuran lampiran melebihi batas 5MB');
      }
      const detectedMime = detectAttachmentMimeFromMagicBytes(attachment.buffer);
      if (!detectedMime) {
        throw new BadRequestException(
          'Format lampiran harus PDF, JPEG, JPG, atau PNG',
        );
      }
      if (detectedMime === 'application/pdf') {
        attachmentUrl = await this.storagePort.upload(
          attachment.buffer,
          'application/pdf',
        );
      } else {
        const reencoded = await reencodeImage(attachment.buffer);
        attachmentUrl = await this.storagePort.upload(reencoded, 'image/jpeg');
      }
    }

    const entity = this.leaveRepo.create({
      nip: employee.nip,
      employeeName: employee.name,
      type: dto.type.trim(),
      startDate: dto.startDate,
      endDate: dto.endDate,
      reason: dto.reason.trim(),
      attachmentUrl,
      status: 'PENDING',
      rejectionReason: null,
    });

    const saved = await this.leaveRepo.save(entity);
    return { statusCode: 201, message: 'Pengajuan dibuat', data: saved };
  }

  async updateStatus(
    id: string,
    status: LeaveStatus,
    rejectionReason?: string,
  ): Promise<LeaveActionResult> {
    const item = await this.leaveRepo.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException(
        `Pengajuan izin dengan id ${id} tidak ditemukan`,
      );
    }

    item.status = status;
    item.rejectionReason = rejectionReason || null;

    const saved = await this.leaveRepo.save(item);
    return {
      statusCode: 200,
      message: `Status berhasil diubah ke ${status}`,
      data: saved,
    };
  }
}
