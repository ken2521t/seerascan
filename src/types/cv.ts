export type UiLang = 'ar' | 'en';
export type ColorSchemePref = 'system' | 'light' | 'dark';

export type CvTemplateId =
  | 'swiss'
  | 'nordic'
  | 'executive'
  | 'bilingual'
  | 'techmono';

export type DiagnosticStatus = 'pass' | 'warn' | 'fail';

export interface XRayCheck {
  id: string;
  status: DiagnosticStatus;
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  points: number;
  maxPoints: number;
}

export interface XRayReport {
  fileName: string;
  fileSizeKb: number;
  pageCount: number;
  wordCount: number;
  charCount: number;
  score: number;
  rawText: string;
  previewDataUrl?: string;
  isDemoBrokenCanva?: boolean;
  detectedEmail?: string;
  detectedPhone?: string;
  detectedLink?: string;
  checks: XRayCheck[];
}

export interface CvExperience {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  bullets: string[];
}

export interface CvEducation {
  id: string;
  degree: string;
  institution: string;
  year: string;
}

export interface CvDraft {
  id: string;
  updatedAt: string;
  lang: UiLang;
  templateId: CvTemplateId;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedinOrPortfolio: string;
  summary: string;
  skills: string[];
  languages: string[];
  experiences: CvExperience[];
  education: CvEducation[];
  certifications: string[];
}

export type LicenseTier = 'FREE' | 'PRO' | 'COACH';

export interface LicensePayload {
  id: string;
  plan: 'PRO' | 'COACH';
  holder: string;
  email?: string;
  issuedAt: string;
}

export interface LicenseRecord {
  token: string;
  payload: LicensePayload;
  activatedAt: string;
}
