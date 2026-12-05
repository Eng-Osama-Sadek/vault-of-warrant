import { CasesRepo } from '../repositories/cases.repo'
import { FilesRepo } from '../repositories/files.repo'
import { AuditService } from './audit.service'
import * as XLSX from 'xlsx'
import { writeFile } from 'node:fs/promises'
import type { CaseListFilter, ExportParams } from '@shared/types'

export class ExportService {
  private cases = new CasesRepo()
  private files = new FilesRepo()
  private audit = new AuditService()

  async export(params: ExportParams, actorId: string): Promise<{ filePath: string; rows: number }> {
    const all: Array<Record<string, string | number>> = []
    // fetch in pages of 500
    let offset = 0
    const pageSize = 500
    for (;;) {
      const page = this.cases.list({ ...params.filter, limit: pageSize, offset })
      for (const c of page.items) {
        all.push({
          'اسم المتهم': c.accusedName,
          'الرقم القومي': c.nationalId,
          'تاريخ الواقعة': c.incidentDate,
          'رقم المحضر': c.policeReport ?? '',
          'العنوان/الجهة': c.location ?? '',
          'حالة الرفع': c.uploadStatus === 'uploaded' ? 'تم الرفع' : 'لم يُرفع',
          'تاريخ الرفع': c.uploadedAt ? new Date(c.uploadedAt).toISOString().slice(0, 10) : '',
          'الرقم المرجعي': c.uploadRef ?? '',
          'عدد الملفات': this.files.countByCase(c.id),
          'تاريخ الإنشاء': new Date(c.createdAt).toISOString()
        })
      }
      offset += pageSize
      if (page.items.length < pageSize) break
      if (offset > page.total) break
    }

    if (params.format === 'csv') {
      const headers = Object.keys(all[0] ?? {})
      const lines: string[] = []
      lines.push(headers.map(csvEscape).join(','))
      for (const row of all) {
        lines.push(headers.map((h) => csvEscape(String(row[h] ?? ''))).join(','))
      }
      await writeFile(params.targetPath, '\uFEFF' + lines.join('\r\n'), 'utf8')
    } else {
      const ws = XLSX.utils.json_to_sheet(all)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Cases')
      XLSX.writeFile(wb, params.targetPath)
    }

    this.audit.record({
      actorId,
      action: 'export.cases',
      entity: 'export',
      entityId: params.targetPath,
      details: { format: params.format, rows: all.length }
    })
    return { filePath: params.targetPath, rows: all.length }
  }
}

function csvEscape(v: string): string {
  if (v.includes(',') || v.includes('"') || v.includes('\n')) {
    return `"${v.replace(/"/g, '""')}"`
  }
  return v
}

export const exportService = new ExportService()