import { canUploadExternalPdf, type EmployerPlanId } from '@web/features/billing'

export const pdfLocked = (plan: EmployerPlanId): boolean => !canUploadExternalPdf(plan)
