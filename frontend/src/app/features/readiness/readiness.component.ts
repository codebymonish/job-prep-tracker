import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ReadinessService } from '../../core/services/readiness.service';
import { ApplicationService } from '../../core/services/application.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ApplicationDetail } from '../../core/models/application.model';
import { JobReadinessResponse, AnalyseResponse } from '../../core/models/readiness.model';

@Component({
  selector: 'app-readiness',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page active" id="page-fit">
      <div class="page-head">
        <div>
          <h1>Readiness</h1>
          <p class="sub">See how your resume matches the jobs you're applying to.</p>
        </div>
      </div>

      <div class="card fit-hero">
        <div>
          <div class="fit-kicker">Your resume</div>
          <div class="fit-title" id="fitResumeState">{{ hasResume ? (resumeName || 'Resume saved') : 'No resume yet' }}</div>
          <div class="muted" id="fitResumeSub">
            {{ resumeUpdated ? ('Last saved ' + (resumeUpdated | date:'mediumDate')) : 'Upload or paste your resume in Profile to see readiness scores.' }}
          </div>
        </div>
        <button class="btn" routerLink="/profile">Update resume</button>
      </div>

      <div class="fit-layout">
        <div class="card panel">
          <div class="fit-toolbar">
            <h3 class="section-title" style="margin:0">Choose jobs</h3>
            <button class="link" (click)="selectAll()">Select all</button>
          </div>
          <div class="pick-list" id="fitPick">
            <div *ngFor="let j of applications"
                 class="pick"
                 [class.on]="selectedJobIds.includes(j.id)"
                 [class.pick-disabled]="!hasJd(j)"
                 (click)="togglePick(j)">
              <div class="tick">
                <svg *ngIf="selectedJobIds.includes(j.id)" class="ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 6 9 17l-5-5"/>
                </svg>
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:600;font-size:0.9375rem;">{{ j.company }}</div>
                <div class="pick-sub">{{ j.roleTitle }} {{ !hasJd(j) ? '· (No JD)' : '' }}</div>
              </div>
            </div>
            <p *ngIf="applications.length === 0" class="muted" style="padding:1rem 0;">No applications found.</p>
          </div>
          <button class="btn btn-primary block mt" (click)="runAnalysis()" [disabled]="isAnalysing || selectedJobIds.length === 0">
            {{ isAnalysing ? 'Analysing...' : 'Analyse selected' }}
          </button>
        </div>

        <div class="fit-results" id="fitResults">
          <div *ngIf="isAnalysing" class="scan-card">
            <div class="scan-beam"></div>
            <div class="scan-title">Comparing resume with selected job requirements...</div>
            <div class="scan-lines"><span></span><span></span><span></span></div>
          </div>

          <!-- Fallback when AI service is unavailable (503) -->
          <div *ngIf="aiUnavailable" class="card panel" style="border-left:4px solid var(--interviewing);padding:1rem;">
            <b>AI Service Offline</b>
            <p class="muted" style="font-size:0.875rem;margin-top:0.25rem;">
              The Gemini AI key is currently unconfigured. Showing keyword-matched sample analysis.
            </p>
          </div>

          <div *ngIf="!isAnalysing && results.length === 0" class="card panel fit-empty" style="text-align:center;">
            <p class="muted">Pick one or more jobs on the left and tap Analyse to check your fit.</p>
          </div>

          <article *ngFor="let r of results; let i = index" class="card fit-card" [style.--i]="i" [style.--c]="getScoreColor(r.score)">
            <div class="fit-card-top">
              <div class="ring">
                <svg viewBox="0 0 36 36" aria-hidden="true">
                  <circle class="bg" cx="18" cy="18" r="15.9"/>
                  <circle class="fg" cx="18" cy="18" r="15.9" [style.stroke-dasharray]="r.score + ' 100'"/>
                </svg>
                <b>{{ r.score }}</b>
              </div>
              <div style="min-width:0">
                <h3>{{ r.company }}</h3>
                <p class="role">{{ r.roleTitle }}</p>
                <span class="verdict">{{ r.verdict }}</span>
              </div>
            </div>
            <div class="fit-cols">
              <div>
                <h4>Strengths</h4>
                <div class="chips">
                  <span *ngFor="let s of r.strengths" class="skill-chip ok">{{ s }}</span>
                  <span *ngIf="!r.strengths || r.strengths.length === 0" class="muted">None matched yet</span>
                </div>
              </div>
              <div>
                <h4>Gaps</h4>
                <div *ngFor="let g of r.gaps" class="gap-item">
                  <span class="skill-chip miss">{{ g.skill }}</span>
                  <span class="lvl">{{ g.priority }}</span>
                </div>
                <span *ngIf="!r.gaps || r.gaps.length === 0" class="muted">No gaps found</span>
              </div>
            </div>
            <h4 class="mt" *ngIf="r.suggestions && r.suggestions.length > 0">How to improve</h4>
            <ul class="tips" *ngIf="r.suggestions && r.suggestions.length > 0">
              <li *ngFor="let t of r.suggestions">{{ t }}</li>
            </ul>
            <h4 class="mt" *ngIf="r.interviewTopics && r.interviewTopics.length > 0">Interview topics</h4>
            <div class="chips" *ngIf="r.interviewTopics && r.interviewTopics.length > 0">
              <span *ngFor="let t of r.interviewTopics" class="skill-chip">{{ t }}</span>
            </div>
            <details class="evidence" *ngIf="r.evidence && r.evidence.length > 0">
              <summary>Evidence from the job description</summary>
              <blockquote *ngFor="let e of r.evidence">{{ e }}</blockquote>
            </details>
          </article>
        </div>
      </div>
      <p class="fit-note">Match scores, skill gaps, suggestions, and interview topics are powered by Trackify AI.</p>
    </section>
  `
})
export class ReadinessComponent implements OnInit {
  private readinessService = inject(ReadinessService);
  private appService = inject(ApplicationService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private route = inject(ActivatedRoute);

  applications: ApplicationDetail[] = [];
  selectedJobIds: string[] = [];
  results: JobReadinessResponse[] = [];

  hasResume = false;
  resumeName = '';
  resumeUpdated?: string;
  isAnalysing = false;
  aiUnavailable = false;

  ngOnInit(): void {
    this.loadProfile();
    this.loadApps();
  }

  hasJd(j: ApplicationDetail): boolean {
    return !!(j.jdText && j.jdText.trim());
  }

  private loadProfile(): void {
    this.authService.getMe().subscribe({
      next: (me) => {
        this.hasResume = !!me.resume?.text;
        this.resumeName = me.resume?.text
          ? (me.name ? me.name + '\'s resume' : 'Resume saved')
          : '';
        this.resumeUpdated = me.resume?.updatedAt;
      }
    });
  }

  private loadApps(): void {
    this.appService.list(0, 100).subscribe({
      next: (res) => {
        const summaries = res.content || [];
        if (summaries.length === 0) {
          this.applications = [];
          return;
        }
        forkJoin(summaries.map(s => this.appService.getById(s.id))).subscribe({
          next: (details) => {
            this.applications = details;
            const pickId = this.route.snapshot.queryParams['pick'];
            if (pickId) {
              const matched = this.applications.find(a => a.id === pickId);
              if (matched && this.hasJd(matched)) {
                this.selectedJobIds = [pickId];
                this.runAnalysis();
              }
            }
          },
          error: () => {
            this.applications = summaries as any;
          }
        });
      }
    });
  }

  togglePick(j: ApplicationDetail): void {
    if (!this.hasJd(j)) return;
    if (this.selectedJobIds.includes(j.id)) {
      this.selectedJobIds = this.selectedJobIds.filter(id => id !== j.id);
    } else {
      this.selectedJobIds.push(j.id);
    }
  }

  selectAll(): void {
    const validIds = this.applications.filter(a => this.hasJd(a)).map(a => a.id);
    if (this.selectedJobIds.length === validIds.length) {
      this.selectedJobIds = [];
    } else {
      this.selectedJobIds = validIds;
    }
  }

  runAnalysis(): void {
    if (this.selectedJobIds.length === 0) return;
    this.isAnalysing = true;
    this.aiUnavailable = false;
    this.results = [];

    this.readinessService.analyse(this.selectedJobIds).subscribe({
      next: (resp: AnalyseResponse) => {
        this.results = resp.results || [];
        this.isAnalysing = false;
        // Notify app shell to update the nav badge
        window.dispatchEvent(new CustomEvent('trackify:readiness-done', { detail: { count: this.results.length } }));
      },
      error: (err: any) => {
        this.isAnalysing = false;
        if (err.status === 503 || (err.error?.detail && err.error.detail.includes('not configured'))) {
          this.aiUnavailable = true;
        } else {
          this.toastService.show(err.error?.detail || err.error?.message || 'Failed to analyse readiness');
        }
      }
    });
  }

  getScoreColor(score: number): string {
    if (score >= 75) return 'var(--offer)';
    if (score >= 50) return 'var(--interviewing)';
    return 'var(--rejected)';
  }
}
