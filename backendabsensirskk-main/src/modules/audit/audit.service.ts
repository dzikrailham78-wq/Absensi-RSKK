import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { In, Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { Employee } from '../employees/entities/employee.entity';
import { QueryAuditLogDto } from './dto/query-audit-log.dto';

export interface RecordAuditLogInput {
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ip?: string | null;
}

export interface AuditLogView {
  id: string;
  at: Date;
  action: string;
  entity: string;
  entityId: string | null;
  ip: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  actorId: string | null;
  actorName: string;
  actorNip: string | null;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  async record(input: RecordAuditLogInput): Promise<void> {
    await this.auditLogRepository.insert({
      actorId: input.actorId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      before: (input.before ?? null) as QueryDeepPartialEntity<
        Record<string, unknown>
      >,
      after: (input.after ?? null) as QueryDeepPartialEntity<
        Record<string, unknown>
      >,
      ip: input.ip ?? null,
      at: new Date(),
    });
  }

  async list(
    query: QueryAuditLogDto,
  ): Promise<{ items: AuditLogView[]; total: number }> {
    const qb = this.auditLogRepository
      .createQueryBuilder('log')
      .orderBy('log.at', 'DESC');

    if (query.entity) {
      qb.andWhere('log.entity = :entity', { entity: query.entity });
    }
    if (query.action) {
      qb.andWhere('log.action = :action', { action: query.action });
    }
    if (query.actorId) {
      qb.andWhere('log.actorId = :actorId', { actorId: query.actorId });
    }

    const limit = Math.min(Number(query.limit) || 200, 500);
    qb.take(limit);

    const [items, total] = await qb.getManyAndCount();

    const actorIds = [
      ...new Set(
        items
          .map((item) => item.actorId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const actors = actorIds.length
      ? await this.employeeRepository.find({ where: { id: In(actorIds) } })
      : [];
    const actorMap = new Map(actors.map((actor) => [actor.id, actor]));

    return {
      total,
      items: items.map((log) => {
        const actor = log.actorId ? actorMap.get(log.actorId) : undefined;
        return {
          id: log.id,
          at: log.at,
          action: log.action,
          entity: log.entity,
          entityId: log.entityId,
          ip: log.ip,
          before: log.before,
          after: log.after,
          actorId: log.actorId,
          actorName: log.actorId ? (actor?.name ?? 'Pengguna tidak ditemukan') : 'Sistem',
          actorNip: actor?.nip ?? null,
        };
      }),
    };
  }
}
