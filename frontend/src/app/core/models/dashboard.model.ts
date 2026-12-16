import { ApplicationStatus } from './application.model';

export interface DashboardFollowUpItem {
  id: string;
  company: string;
  roleTitle: string;
  status: ApplicationStatus;
  followUpDate: string;
  source: string;
}

export interface DashboardNeedsAttentionItem {
  id: string;
  company: string;
  roleTitle: string;
  status: ApplicationStatus;
  updatedAt: string;
  daysQuiet: number;
}

export interface DashboardDayChartItem {
  date: string;
  dayOfWeek: string;
  count: number;
}

export interface DashboardRecentActivityItem {
  id: string;
  company: string;
  roleTitle: string;
  fromStatus: ApplicationStatus;
  toStatus: ApplicationStatus;
  changedAt: string;
}

export interface DashboardResponse {
  total: number;
  applied: number;
  interviewing: number;
  active: number;
  offers: number;
  rejected: number;
  withdrawn: number;
  interviewRate: number;
  followUps: DashboardFollowUpItem[];
  needsAttention: DashboardNeedsAttentionItem[];
  last7DaysChart: DashboardDayChartItem[];
  recentActivity: DashboardRecentActivityItem[];
}
