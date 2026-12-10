import { writePlanFile } from '../common/uploads/plan-storage';
import { BadRequestException, Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
} from 'fs';
import { realpath, stat } from 'fs/promises';
import { basename, extname, join, sep } from 'path';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  assertUploadFile,
  contentTypeForExt,
  randomStoredFilename,
} from '../common/uploads/upload-policy';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import {
  assertHrmDocumentPermission,
  externalHrmDocumentUrl,
  hrmDocumentFileKey,
  isUploadDocumentUrl,
} from './hrm-document-file';
import { CreateEmployeeDocumentDto, UploadEmployeeDocumentMetaDto } from './dto/document.dto';
import type { HrmActor } from './hrm-employees.service';
import { HrmEmployeesService } from './hrm-employees.service';

type UploadedFile = {
  originalname?: string;
  mimetype?: string;
  size?: number;
  buffer?: Buffer;
  path?: string;
  stream?: Readable;
};

@Injectable()
export class HrmDocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly employees: HrmEmployeesService,
    private readonly config: ConfigService,
  ) {}

  private uploadsRoot() {
    return join(process.cwd(), 'uploads', 'hrm');
  }

  private serializeDoc<T extends { id: string; fileUrl?: string | null }>(doc: T): T {
    if (!doc?.fileUrl) return doc;
    if (isUploadDocumentUrl(doc.fileUrl)) {
      return { ...doc, fileUrl: `/api/v1/hrm/documents/${encodeURIComponent(doc.id)}/download` };
    }
    try {
      return { ...doc, fileUrl: externalHrmDocumentUrl(doc.fileUrl) };
    } catch {
      return { ...doc, fileUrl: '' };
    }
  }

  async listByEmployee(organizationId: string, employeeId: string, user: AuthUser) {
    assertHrmDocumentPermission(user, organizationId, 'hrm.document.read');
    await this.employees.ensureEmployee(organizationId, employeeId);
    const rows = await this.prisma.employeeDocument.findMany({
      where: { organizationId, employeeId, isArchived: false },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.serializeDoc(r));
  }

  async create(
    organizationId: string,
    employeeId: string,
    dto: CreateEmployeeDocumentDto,
    actor?: HrmActor,
  ) {
    assertHrmDocumentPermission(actor?.auth, organizationId, 'hrm.document.write');
    const employee = await this.employees.ensureEmployee(organizationId, employeeId);

    let fileUrl: string;
    let fileKey: string | undefined;
    if (isUploadDocumentUrl(dto.fileUrl)) {
      fileKey = hrmDocumentFileKey(organizationId, dto.fileUrl, dto.fileKey);
      const source = await this.prisma.employeeDocument.findFirst({
        where: {
          organizationId,
          employeeId,
          isArchived: false,
          OR: [{ fileKey }, { fileUrl: `/uploads/${fileKey}` }, { fileUrl: dto.fileUrl }],
        },
        select: { id: true },
      });
      if (!source) throw new BadRequestException('Vui lòng tải file lên hồ sơ nhân viên trước');
      fileUrl = `/uploads/${fileKey}`;
    } else {
      if (dto.fileKey) throw new BadRequestException('Không gán fileKey cho liên kết ngoài');
      fileUrl = externalHrmDocumentUrl(dto.fileUrl);
    }

    const document = await this.prisma.employeeDocument.create({
      data: {
        organizationId,
        employeeId,
        branchId: employee.branchId,
        title: dto.title,
        type: dto.type,
        fileUrl,
        fileKey,
        mimeType: dto.mimeType,
        sizeBytes: dto.sizeBytes,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        uploadedById: actor?.userId,
      },
    });

    await this.audit.log({
      organizationId,
      userId: actor?.userId,
      action: 'hrm.document.create',
      entityType: 'EmployeeDocument',
      entityId: document.id,
      metadata: {
        after: {
          employeeId,
          title: document.title,
          type: document.type,
          fileUrl: document.fileUrl,
        },
      },
      ipAddress: actor?.ipAddress,
    });

    return this.serializeDoc(document);
  }

  async upload(
    organizationId: string,
    employeeId: string,
    file: UploadedFile | undefined,
    meta: UploadEmployeeDocumentMetaDto,
    actor?: HrmActor,
  ) {
    assertHrmDocumentPermission(actor?.auth, organizationId, 'hrm.document.write');
    if (!file?.buffer && !file?.path && !file?.stream) {
      throw new BadRequestException('Thiếu file upload');
    }

    assertUploadFile('document', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size ?? file.buffer?.length,
    });

    const employee = await this.employees.ensureEmployee(organizationId, employeeId);
    const dir = join(this.uploadsRoot(), organizationId);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    const { filename } = randomStoredFilename(file.originalname || 'file.pdf');
    const absPath = join(dir, filename);
    const fileKey = `hrm/${organizationId}/${filename}`;

    await writePlanFile(
      this.prisma,
      organizationId,
      absPath,
      file.buffer?.length ?? file.size ?? 0,
      async () => {
        if (file.buffer) {
          writeFileSync(absPath, file.buffer);
        } else if (file.stream) {
          await pipeline(file.stream, createWriteStream(absPath));
        } else if (file.path) {
          copyFileSync(file.path, absPath);
        }
      },
    );

    const storedPath = `/uploads/hrm/${organizationId}/${filename}`;

    const document = await this.prisma.employeeDocument.create({
      data: {
        organizationId,
        employeeId,
        branchId: employee.branchId,
        title: meta.title,
        type: meta.type,
        fileUrl: storedPath,
        fileKey,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        issuedAt: meta.issuedAt ? new Date(meta.issuedAt) : undefined,
        expiresAt: meta.expiresAt ? new Date(meta.expiresAt) : undefined,
        uploadedById: actor?.userId,
      },
    });

    await this.audit.log({
      organizationId,
      userId: actor?.userId,
      action: 'hrm.document.upload',
      entityType: 'EmployeeDocument',
      entityId: document.id,
      metadata: {
        after: {
          employeeId,
          title: document.title,
          type: document.type,
          fileUrl: document.fileUrl,
          fileKey: document.fileKey,
        },
      },
      ipAddress: actor?.ipAddress,
    });

    return this.serializeDoc(document);
  }

  async archive(organizationId: string, id: string, actor?: HrmActor) {
    assertHrmDocumentPermission(actor?.auth, organizationId, 'hrm.document.write');
    const existing = await this.prisma.employeeDocument.findFirst({
      where: { id, organizationId },
    });
    if (!existing) throw new NotFoundException('Tài liệu không tồn tại');
    if (existing.isArchived) {
      return this.serializeDoc(existing);
    }

    const document = await this.prisma.employeeDocument.update({
      where: { id },
      data: { isArchived: true },
    });

    await this.audit.log({
      organizationId,
      userId: actor?.userId,
      action: 'hrm.document.archive',
      entityType: 'EmployeeDocument',
      entityId: id,
      metadata: {
        before: { isArchived: false },
        after: { isArchived: true },
      },
      ipAddress: actor?.ipAddress,
    });

    return this.serializeDoc(document);
  }

  async download(user: AuthUser, id: string) {
    // Do not rely on the short-lived JWT-user permission cache for private files.
    const current = await this.prisma.user.findFirst({
      where: {
        id: user.id,
        organizationId: user.organizationId,
        isActive: true,
        deletedAt: null,
        accountScope: 'FULL',
        organization: { isActive: true },
      },
      select: {
        role: {
          select: {
            code: true,
            permissions: { select: { permission: { select: { code: true } } } },
          },
        },
      },
    });
    const actor = current
      ? {
          ...user,
          role: current.role.code,
          permissions: current.role.permissions.map((row) => row.permission.code),
        }
      : undefined;
    assertHrmDocumentPermission(actor, user.organizationId, 'hrm.document.read');
    const document = await this.prisma.employeeDocument.findFirst({
      where: { id, organizationId: user.organizationId, isArchived: false },
    });
    if (!document) throw new NotFoundException('Tài liệu không tồn tại');
    const key = hrmDocumentFileKey(user.organizationId, document.fileUrl, document.fileKey);
    let root: string, absolute: string;
    let size: number;
    try {
      root = await realpath(this.uploadsRoot());
      const tenantRoot = join(root, user.organizationId);
      if (!tenantRoot.startsWith(root + sep)) throw new Error('Outside HR storage');
      absolute = await realpath(join(tenantRoot, basename(key)));
      if (!absolute.startsWith(tenantRoot + sep)) throw new Error('Outside HR storage');
      const info = await stat(absolute);
      if (!info.isFile()) throw new Error('Not a file');
      size = info.size;
    } catch {
      throw new NotFoundException('File không tồn tại');
    }
    if (size > 50 * 1024 * 1024) throw new BadRequestException('File vượt dung lượng cho phép');
    return {
      file: new StreamableFile(createReadStream(absolute)),
      filename: basename(key),
      contentType: contentTypeForExt(extname(key).toLowerCase()),
      size,
    };
  }
}
