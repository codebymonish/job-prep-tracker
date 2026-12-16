export interface SkillGapItem {
  skill: string;
  priority: string;
}

export interface JobReadinessResponse {
  id?: string;
  applicationId: string;
  company: string;
  roleTitle: string;
  score: number;
  verdict: string;
  strengths: string[];
  gaps: SkillGapItem[];
  suggestions: string[];
  interviewTopics: string[];
  evidence: string[];
  isOutdated?: boolean;
  analyzedAt?: string;
}

export interface AnalyseRequest {
  jobIds: string[];
}

export interface AnalyseResponse {
  results: JobReadinessResponse[];
  commonGaps?: string[];
}
