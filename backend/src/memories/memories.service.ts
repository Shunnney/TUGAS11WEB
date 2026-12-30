import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Repository } from 'typeorm';
import { UPLOADS_DIR } from '../uploads/uploads.controller';
import { AddPhotosDto, CreateMemoryDto, UpdateMemoryDto, UpdatePhotoDto } from './dto';
import { MemoryPhoto } from './memory-photo.entity';
import { Memory } from './memory.entity';

interface MemoryFilters {
  category?: string;
  search?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  tag?: string;
}

@Injectable()
export class MemoriesService {
  constructor(
    @InjectRepository(Memory) private repo: Repository<Memory>,
    @InjectRepository(MemoryPhoto) private photosRepo: Repository<MemoryPhoto>,
  ) {}

  private serialize(memory: Memory) {
    const orderedPhotos = [...(memory.photos ?? [])].sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    const coverUrl = memory.imageUrl || orderedPhotos[0]?.url || '';
    const photoCount = orderedPhotos.length > 0 ? orderedPhotos.length : coverUrl ? 1 : 0;
    return {
      ...memory,
      imageUrl: coverUrl,
      tags: Array.isArray(memory.tags) ? memory.tags : [],
      scrapbookElements: Array.isArray(memory.scrapbookElements) ? memory.scrapbookElements : [],
      extraSpreads: typeof memory.extraSpreads === 'number' ? memory.extraSpreads : 0,
      photos: orderedPhotos,
      photoCount,
    };
  }

  private cleanTags(tags?: string[]): string[] {
    if (!Array.isArray(tags)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of tags) {
      const cleaned = raw.replace(/^#+/, '').trim().toLowerCase().slice(0, 30);
      if (!cleaned || seen.has(cleaned)) continue;
      seen.add(cleaned);
      out.push(cleaned);
      if (out.length >= 10) break;
    }
    return out;
  }

  private safeRemoveLocalUpload(url?: string) {
    if (!url || !url.startsWith('/uploads/')) return;
    const base = path.basename(url);
    if (!base || base.includes('..') || base.includes('/') || base.includes('\\')) return;
    const full = path.join(UPLOADS_DIR, base);
    if (full.startsWith(UPLOADS_DIR) && fs.existsSync(full)) {
      fs.unlink(full, () => {});
    }
  }

  async findAll(userId: string, filters: MemoryFilters = {}) {
    const qb = this.repo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.photos', 'p')
      .where('m.userId = :userId', { userId })
      .orderBy('m.memoryDate', 'DESC')
      .addOrderBy('m.createdAt', 'DESC')
      .addOrderBy('p.sortOrder', 'ASC')
      .addOrderBy('p.createdAt', 'ASC');

    if (filters.category && filters.category !== 'all') {
      qb.andWhere('m.category = :category', { category: filters.category });
    }
    if (filters.location && filters.location.trim()) {
      qb.andWhere('LOWER(m.location) LIKE :loc', { loc: `%${filters.location.trim().toLowerCase()}%` });
    }
    if (filters.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(filters.dateFrom)) {
      qb.andWhere('m.memoryDate >= :dateFrom', { dateFrom: filters.dateFrom });
    }
    if (filters.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(filters.dateTo)) {
      qb.andWhere('m.memoryDate <= :dateTo', { dateTo: filters.dateTo });
    }
    if (filters.search && filters.search.trim()) {
      const q = `%${filters.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(m.title) LIKE :q OR LOWER(m.caption) LIKE :q OR LOWER(m.location) LIKE :q OR LOWER(CAST(m.tags AS text)) LIKE :q)',
        { q },
      );
    }

    const rows = await qb.getMany();
    const serialized = rows.map((m) => this.serialize(m));

    if (filters.tag && filters.tag.trim()) {
      const targetTag = filters.tag.trim().toLowerCase();
      return serialized.filter((m) => m.tags.includes(targetTag));
    }
    return serialized;
  }

  private async owned(userId: string, id: string) {
    const item = await this.repo.findOne({ where: { id, userId }, relations: ['photos'] });
    if (!item) throw new NotFoundException('Memory album not found');
    return item;
  }

  async create(userId: string, dto: CreateMemoryDto) {
    const photosInput = dto.photos ?? [];
    const coverUrl = dto.imageUrl?.trim() || photosInput[0]?.url || '';

    const memory = await this.repo.save(
      this.repo.create({
        userId,
        title: dto.title.trim(),
        caption: dto.caption?.trim() ?? '',
        imageUrl: coverUrl,
        memoryDate: dto.memoryDate ?? '',
        location: dto.location?.trim() ?? '',
        category: dto.category ?? 'daily',
        mood: dto.mood?.trim() ?? '',
        tags: this.cleanTags(dto.tags),
        scrapbookElements: dto.scrapbookElements ?? [],
        extraSpreads: dto.extraSpreads ?? 0,
        featured: Boolean(dto.featured),
      }),
    );

    if (photosInput.length > 0) {
      const photoEntities = photosInput.map((p, idx) =>
        this.photosRepo.create({
          memoryId: memory.id,
          userId,
          url: p.url,
          filename: p.filename ?? (p.url.startsWith('/uploads/') ? path.basename(p.url) : ''),
          caption: p.caption?.trim() ?? '',
          metaLabel: p.metaLabel?.trim() ?? '',
          pageNumber: p.pageNumber ?? null,
          sortOrder: idx,
        }),
      );
      await this.photosRepo.save(photoEntities);
    } else if (coverUrl) {
      await this.photosRepo.save(
        this.photosRepo.create({
          memoryId: memory.id,
          userId,
          url: coverUrl,
          filename: coverUrl.startsWith('/uploads/') ? path.basename(coverUrl) : '',
          caption: '',
          metaLabel: '',
          pageNumber: null,
          sortOrder: 0,
        }),
      );
    }

    return this.serialize(await this.owned(userId, memory.id));
  }

  async update(userId: string, id: string, dto: UpdateMemoryDto) {
    const item = await this.owned(userId, id);
    const { addPhotos, tags, ...rest } = dto;

    if (tags !== undefined) {
      item.tags = this.cleanTags(tags);
    }
    Object.assign(item, rest);
    const { photos: _photos, ...albumColumns } = item;
    await this.repo.update({ id: item.id, userId }, albumColumns);

    if (addPhotos && addPhotos.length > 0) {
      await this.addPhotos(userId, id, { photos: addPhotos });
    }

    return this.serialize(await this.owned(userId, id));
  }

  async addPhotos(userId: string, memoryId: string, dto: AddPhotosDto) {
    const item = await this.owned(userId, memoryId);
    const maxOrder = (item.photos ?? []).reduce((m, p) => Math.max(m, p.sortOrder), -1);

    const created = dto.photos.map((p, idx) =>
      this.photosRepo.create({
        memoryId: item.id,
        userId,
        url: p.url,
        filename: p.filename ?? (p.url.startsWith('/uploads/') ? path.basename(p.url) : ''),
        caption: p.caption?.trim() ?? '',
        metaLabel: p.metaLabel?.trim() ?? '',
        pageNumber: p.pageNumber ?? null,
        sortOrder: maxOrder + 1 + idx,
      }),
    );
    await this.photosRepo.save(created);

    if (!item.imageUrl && created[0]?.url) {
      await this.repo.update({ id: item.id, userId }, { imageUrl: created[0].url });
    }

    return this.serialize(await this.owned(userId, memoryId));
  }

  async updatePhoto(userId: string, memoryId: string, photoId: string, dto: UpdatePhotoDto) {
    const item = await this.owned(userId, memoryId);
    const target = await this.photosRepo.findOneBy({ id: photoId, memoryId: item.id, userId });
    if (!target) throw new NotFoundException('Photo not found in this album');

    Object.assign(target, dto);
    await this.photosRepo.save(target);
    return this.serialize(await this.owned(userId, memoryId));
  }

  async removePhoto(userId: string, memoryId: string, photoId: string) {
    const item = await this.owned(userId, memoryId);
    const target = await this.photosRepo.findOneBy({ id: photoId, memoryId: item.id, userId });
    if (!target) throw new NotFoundException('Photo not found in this album');

    const removedUrl = target.url;
    await this.photosRepo.remove(target);

    const remaining = await this.photosRepo.find({
      where: { memoryId: item.id, userId },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });

    if (item.imageUrl === removedUrl) {
      await this.repo.update({ id: item.id, userId }, { imageUrl: remaining[0]?.url ?? '' });
    }

    const stillReferenced = await this.photosRepo.count({ where: { url: removedUrl } });
    if (stillReferenced === 0) {
      this.safeRemoveLocalUpload(removedUrl);
    }

    return this.serialize(await this.owned(userId, memoryId));
  }

  async remove(userId: string, id: string) {
    const item = await this.owned(userId, id);
    const urls = new Set<string>();
    if (item.imageUrl) urls.add(item.imageUrl);
    for (const p of item.photos ?? []) {
      if (p.url) urls.add(p.url);
    }
    await this.repo.remove(item);

    for (const url of urls) {
      const stillReferenced = await this.photosRepo.count({ where: { url } });
      if (stillReferenced === 0) {
        this.safeRemoveLocalUpload(url);
      }
    }
  }
}
