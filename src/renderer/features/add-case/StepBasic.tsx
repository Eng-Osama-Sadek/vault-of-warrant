import { useTranslation } from 'react-i18next'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { parseNationalId } from '@shared/national-id'

export interface BasicState {
  accusedName: string
  nationalId: string
  incidentDate: string
  policeReport: string
  location: string
  notes: string
  uploadStatus: 'not_uploaded' | 'uploaded'
  uploadRef: string
}

export function StepBasic({
  state,
  onChange
}: {
  state: BasicState
  onChange: (patch: Partial<BasicState>) => void
}) {
  const { t } = useTranslation()
  const nid = parseNationalId(state.nationalId)
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <Label>{t('addCase.accusedName')} *</Label>
        <Input value={state.accusedName} onChange={(e) => onChange({ accusedName: e.target.value })} />
      </div>
      <div>
        <Label>{t('addCase.nationalId')} *</Label>
        <Input
          value={state.nationalId}
          onChange={(e) => onChange({ nationalId: e.target.value })}
          placeholder="14 رقم"
          inputMode="numeric"
        />
        {state.nationalId.length > 0 && (
          <div className={`text-xs mt-1 ${nid.ok ? 'text-emerald-400' : 'text-red-400'}`}>
            {nid.ok ? `✔ ${nid.birthDate} — ${nid.gender === 'male' ? 'ذكر' : 'أنثى'}` : nid.error}
          </div>
        )}
      </div>
      <div>
        <Label>{t('addCase.incidentDate')} *</Label>
        <Input
          type="date"
          value={state.incidentDate}
          onChange={(e) => onChange({ incidentDate: e.target.value })}
        />
      </div>
      <div>
        <Label>{t('addCase.policeReport')}</Label>
        <Input value={state.policeReport} onChange={(e) => onChange({ policeReport: e.target.value })} />
      </div>
      <div className="md:col-span-2">
        <Label>{t('addCase.location')}</Label>
        <Input value={state.location} onChange={(e) => onChange({ location: e.target.value })} />
      </div>
      <div className="md:col-span-2">
        <Label>{t('addCase.notes')}</Label>
        <textarea
          className="w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel-2))]/70 p-3 text-sm min-h-[80px]"
          value={state.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
        />
      </div>
      <div>
        <Label>{t('addCase.uploadStatus')}</Label>
        <select
          className="h-10 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel-2))]/70 px-3 text-sm"
          value={state.uploadStatus}
          onChange={(e) => onChange({ uploadStatus: e.target.value as 'not_uploaded' | 'uploaded' })}
        >
          <option value="not_uploaded">{t('cases.notUploaded')}</option>
          <option value="uploaded">{t('cases.uploaded')}</option>
        </select>
      </div>
      {state.uploadStatus === 'uploaded' && (
        <div>
          <Label>{t('addCase.uploadRef')}</Label>
          <Input value={state.uploadRef} onChange={(e) => onChange({ uploadRef: e.target.value })} />
        </div>
      )}
    </div>
  )
}