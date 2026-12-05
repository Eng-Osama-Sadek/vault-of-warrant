import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { StepBasic, type BasicState } from './StepBasic'
import { StepFiles } from './StepFiles'
import { StepReview } from './StepReview'
import { Button } from '../../components/ui/button'
import { Progress } from '../../components/ui/progress'
import { withToken, toMsg } from '../../lib/ipc'
import type { IngestedFileMeta } from '@shared/types'

export function AddCaseWizard() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)

  const [basic, setBasic] = useState<BasicState>({
    accusedName: '',
    nationalId: '',
    incidentDate: new Date().toISOString().slice(0, 10),
    policeReport: '',
    location: '',
    notes: '',
    uploadStatus: 'not_uploaded',
    uploadRef: ''
  })
  const [files, setFiles] = useState<IngestedFileMeta[]>([])
  const [allowOverride, setAllowOverride] = useState(false)
  const [overrideReason, setOverrideReason] = useState('')

  const canNext =
    step === 0
      ? basic.accusedName.trim().length >= 2 &&
        /^\d{14}$/.test(basic.nationalId.replace(/\s|-/g, '')) &&
        /^\d{4}-\d{2}-\d{2}$/.test(basic.incidentDate)
      : step === 1
        ? files.length > 0
        : true

  const submit = async () => {
    setBusy(true)
    try {
      const payload = {
        accusedName: basic.accusedName.trim(),
        nationalId: basic.nationalId.replace(/\s|-/g, ''),
        incidentDate: basic.incidentDate,
        policeReport: basic.policeReport || undefined,
        location: basic.location || undefined,
        notes: basic.notes || undefined,
        uploadStatus: basic.uploadStatus,
        uploadedAt: basic.uploadStatus === 'uploaded' ? Date.now() : null,
        uploadRef: basic.uploadRef || null,
        files,
        ingestOptions: { allowExactDuplicate: allowOverride, overrideReason: allowOverride ? overrideReason : undefined }
      }
      const res = (await withToken((tk) => window.vault.cases.create(tk, payload))) as {
        case: { id: string }
      }
      toast.success(t('settings.saved'))
      nav(`/cases/${res.case.id}`)
    } catch (e) {
      toast.error(toMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">{t('nav.addCase')}</h1>
      <Progress value={((step + 1) / 3) * 100} />
      <div className="flex gap-2 text-xs">
        {[t('addCase.step1'), t('addCase.step2'), t('addCase.step3')].map((s, i) => (
          <div
            key={s}
            className={`rounded-full px-3 py-1 ${
              i === step ? 'bg-[hsl(var(--primary))] text-black' : 'bg-[hsl(var(--panel-2))]'
            }`}
          >
            {s}
          </div>
        ))}
      </div>

      <div className="glass p-4">
        {step === 0 && (
          <StepBasic state={basic} onChange={(p) => setBasic({ ...basic, ...p })} />
        )}
        {step === 1 && <StepFiles files={files} setFiles={setFiles} />}
        {step === 2 && (
          <StepReview
            basic={basic}
            files={files}
            onOverrideChange={(a, r) => {
              setAllowOverride(a)
              setOverrideReason(r)
            }}
          />
        )}
      </div>

      <div className="flex justify-between">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          {t('common.back')}
        </Button>
        {step < 2 ? (
          <Button disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
            {t('common.next')}
          </Button>
        ) : (
          <Button disabled={busy} onClick={submit}>
            {t('addCase.save')}
          </Button>
        )}
      </div>
    </div>
  )
}