import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApplicationService } from '../../../core/services/application.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  ApplicationDetail,
  ApplicationStatus,
  ApplicationStatusHistory,
  ApplicationSummary,
  ALLOWED_TRANSITIONS
} from '../../../core/models/application.model';

@Component({
  selector: 'app-application-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page" id="page-applications">
      
      <!-- Page Header & Controls -->
      <header class="page-head">
        <div>
          <h1>Applications</h1>
          <p class="sub">Filter, sort, and move your pipeline forward.</p>
        </div>
        <div class="head-actions">
          <div class="seg wide-only" role="group" aria-label="View">
            <button [class.active]="viewMode === 'list'" (click)="viewMode = 'list'">
              <svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>
              </svg>
              List
            </button>
            <button [class.active]="viewMode === 'board'" (click)="viewMode = 'board'">
              <svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>
              </svg>
              Board
            </button>
          </div>
          <button class="btn desk-only" (click)="exportCsv()">
            <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/>
            </svg>
            Export CSV
          </button>
          <button class="btn btn-primary" (click)="openNewApp()">+ New application</button>
        </div>
      </header>

      <!-- Toolbar: Search, Sort -->
      <div class="toolbar">
        
        <!-- Mobile search toggle -->
        <button class="icon-btn mob-only" (click)="toggleMobileSearch()" aria-label="Search">
          <svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
        </button>

        <!-- Search Input -->
        <div class="search" id="searchWrap" [class.open]="mobileSearchOpen">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:0.8rem;top:50%;transform:translateY(-50%);color:var(--text-2);pointer-events:none;display:block;">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input id="search"
                 [(ngModel)]="searchQuery"
                 (input)="onSearchChange()"
                 placeholder="Search company or role…"
                 style="padding-left:2.4rem;">
        </div>

        <!-- Sort Select -->
        <select id="sort" [(ngModel)]="sortBy" (change)="onSortChange()" class="sort">
          <option value="recent">Recently updated</option>
          <option value="applied">Date applied</option>
          <option value="company">Company A–Z</option>
        </select>

      </div>

      <!-- Status Filter Tabs (List Mode) -->
      <nav id="tabs" class="tabs" style="display:flex;gap:0.25rem;overflow-x:auto;border-bottom:1px solid var(--border);margin-bottom:1rem;">
        <button *ngFor="let tab of tabs"
                class="tab"
                [class.active]="selectedFilter === tab.key"
                (click)="setFilter(tab.key)">
          <span>{{ tab.label }}</span>
          <span class="count">{{ getTabCount(tab.key) }}</span>
        </button>
      </nav>

      <!-- Skeletons -->
      <div *ngIf="isLoading" style="display:flex;flex-direction:column;gap:0.75rem;">
        <div class="skel" style="height:90px;border-radius:12px;"></div>
        <div class="skel" style="height:90px;border-radius:12px;"></div>
        <div class="skel" style="height:90px;border-radius:12px;"></div>
      </div>

      <!-- Empty State -->
      <div *ngIf="!isLoading && filteredApplications.length === 0" class="empty card panel" style="padding:3rem 1rem;text-align:center;">
        <div style="font-size:2rem;margin-bottom:0.5rem;">📂</div>
        <h3 style="font-size:1.125rem;font-weight:600;margin-bottom:0.25rem;">No applications found</h3>
        <p class="muted" style="font-size:0.875rem;max-width:360px;margin:0 auto 1rem;">
          {{ searchQuery ? 'Try adjusting your search terms or filters.' : 'Track your applications and keep follow-ups on schedule.' }}
        </p>
        <button class="btn btn-primary" (click)="openNewApp()">+ Add your first application</button>
      </div>

      <!-- 1. List View Grid -->
      <div *ngIf="!isLoading && viewMode === 'list' && filteredApplications.length > 0"
           id="listWrap"
           class="list-grid">
        
        <div *ngFor="let app of filteredApplications; let i = index"
             class="swipe"
             [style.--i]="i"
             (touchstart)="onTouchStart($event, app)"
             (touchmove)="onTouchMove($event)"
             (touchend)="onTouchEnd($event, app)">
          <!-- Swipe backgrounds (mobile) -->
          <div class="swipe-bg left">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            Reject
          </div>
          <div class="swipe-bg right">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            Next
          </div>
          <article class="card job" (click)="openDetail(app.id)">
            
            <div class="job-top">
              <div style="flex:1;min-width:0;">
                <h3>{{ app.company }}</h3>
                <div class="role">{{ app.roleTitle }}</div>
              </div>

              <!-- Quick Status Select on Desktop -->
              <select class="status-select desk-only"
                      [value]="app.status"
                      (click)="$event.stopPropagation()"
                      (change)="onCardStatusChange(app, $event)">
                <option value="APPLIED">Applied</option>
                <option value="INTERVIEWING">Interviewing</option>
                <option value="OFFER">Offer</option>
                <option value="REJECTED">Rejected</option>
                <option value="WITHDRAWN">Withdrawn</option>
              </select>
            </div>

            <!-- Metadata row -->
            <div class="job-meta">
              <span class="pill" [class]="'s-' + app.status.toLowerCase()">{{ app.status | titlecase }}</span>
              <span *ngIf="app.source" class="chip">{{ app.source }}</span>
              <span *ngIf="app.location" class="chip loc">{{ app.location }}</span>
              <span *ngIf="isFollowUpDue(app)" class="flag">Follow-up due</span>
              <span *ngIf="isStale(app)" class="flag" style="color:var(--rejected);">Quiet 14d+</span>
            </div>

            <!-- Applied date -->
            <div class="muted" style="font-size:0.75rem;margin-top:auto;border-top:1px solid var(--border);padding-top:0.4rem;">
              Applied on {{ app.appliedDate | date:'mediumDate' }}
            </div>
          </article>
        </div>

      </div>

      <!-- 2. Kanban Board View -->
      <div *ngIf="!isLoading && viewMode === 'board'"
           class="board"
           style="display:grid;grid-template-columns:repeat(5,minmax(220px,1fr));gap:0.75rem;align-items:start;overflow-x:auto;padding-bottom:1rem;">
        
        <div *ngFor="let col of boardColumns"
             class="col card"
             (dragover)="onDragOver($event)"
             (drop)="onDrop($event, col.status)"
             style="background:var(--surface-2);border-radius:12px;padding:0.6rem;min-height:420px;display:flex;flex-direction:column;gap:0.5rem;">
          
          <div class="col-head" style="display:flex;justify-content:space-between;align-items:center;padding:0.25rem 0.4rem 0.4rem;">
            <span style="font-size:0.8125rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-2);">
              {{ col.label }}
            </span>
            <span class="count" style="font-size:0.75rem;font-weight:600;background:var(--surface);border-radius:99px;padding:0.05rem 0.45rem;">
              {{ getBoardColumnApps(col.status).length }}
            </span>
          </div>

          <!-- Draggable cards -->
          <article *ngFor="let bJob of getBoardColumnApps(col.status)"
                   class="card bcard"
                   draggable="true"
                   (dragstart)="onDragStart($event, bJob)"
                   (click)="openDetail(bJob.id)"
                   style="padding:0.75rem 0.85rem;cursor:grab;display:flex;flex-direction:column;gap:0.35rem;background:var(--surface);">
            <div style="font-weight:700;font-size:0.9375rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              {{ bJob.company }}
            </div>
            <div class="muted" style="font-size:0.8125rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              {{ bJob.roleTitle }}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.75rem;margin-top:0.35rem;" class="muted">
              <span>{{ bJob.source || 'Other' }}</span>
              <span>{{ bJob.appliedDate | date:'shortDate' }}</span>
            </div>
          </article>

          <div *ngIf="getBoardColumnApps(col.status).length === 0" class="muted" style="text-align:center;padding:2rem 0.5rem;font-size:0.8125rem;">
            Drop here
          </div>

        </div>

      </div>

      <!-- Slide-Over Detail Drawer -->
      <div *ngIf="selectedDetail" class="backdrop open" (click)="closeDetail()"></div>
      <aside *ngIf="selectedDetail"
             class="sheet open"
             data-kind="detail"
             role="dialog"
             aria-modal="true"
             style="box-shadow:-8px 0 30px rgba(0,0,0,0.2);">
        
        <header class="sheet-head">
          <button class="icon-btn" (click)="closeDetail()" aria-label="Close details">✕</button>
          <h3 class="sheet-title">{{ selectedDetail.company }}</h3>
          <button class="btn btn-danger" style="min-height:36px;padding:0.25rem 0.65rem;font-size:0.8125rem;" (click)="deleteSelectedApp()">
            Delete
          </button>
        </header>

        <div class="sheet-body" style="display:flex;flex-direction:column;gap:1.25rem;">
          
          <!-- Detail Head -->
          <div class="detail-head">
            <h2 style="font-size:1.375rem;font-weight:700;">{{ selectedDetail.roleTitle }}</h2>
            <div class="sub" style="display:flex;align-items:center;gap:0.5rem;margin-top:0.25rem;">
              <span class="pill" [class]="'s-' + selectedDetail.status.toLowerCase()">
                {{ selectedDetail.status | titlecase }}
              </span>
              <span *ngIf="selectedDetail.location">· {{ selectedDetail.location }}</span>
              <span *ngIf="selectedDetail.salary">· {{ selectedDetail.salary }}</span>
            </div>
          </div>

          <!-- Quick Move Status Stepper -->
          <div class="card panel" style="padding:0.9rem;">
            <span class="section-title" style="margin-bottom:0.5rem;">Update Status</span>
            <div class="status-row" style="display:flex;gap:0.4rem;overflow-x:auto;padding-bottom:0.2rem;">
              <button *ngFor="let s of ['APPLIED', 'INTERVIEWING', 'OFFER', 'REJECTED', 'WITHDRAWN']"
                      class="status-btn"
                      [class.active]="selectedDetail.status === s"
                      [class]="'s-' + s.toLowerCase()"
                      (click)="changeDetailStatus(s)">
                {{ s | titlecase }}
              </button>
            </div>
          </div>

          <!-- Key Details Grid -->
          <dl class="kv card panel" style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem 1rem;padding:0.9rem;margin:0;">
            <div>
              <dt class="muted" style="font-size:0.8125rem;">Source</dt>
              <dd style="font-weight:600;margin:0.15rem 0 0 0;">{{ selectedDetail.source || 'LinkedIn' }}</dd>
            </div>
            <div>
              <dt class="muted" style="font-size:0.8125rem;">Applied Date</dt>
              <dd style="font-weight:600;margin:0.15rem 0 0 0;">{{ selectedDetail.appliedDate | date:'mediumDate' }}</dd>
            </div>
            <div>
              <dt class="muted" style="font-size:0.8125rem;">Follow-up Date</dt>
              <dd style="font-weight:600;margin:0.15rem 0 0 0;">
                <input type="date"
                       [value]="selectedDetail.followUpDate || ''"
                       (change)="onDetailFollowUpChange($event)"
                       style="min-height:32px;padding:0.2rem 0.4rem;font-size:0.8125rem;border-radius:6px;">
              </dd>
            </div>
            <div>
              <dt class="muted" style="font-size:0.8125rem;">Job Link</dt>
              <dd style="font-weight:600;margin:0.15rem 0 0 0;">
                <a *ngIf="selectedDetail.jobLink" [href]="selectedDetail.jobLink" target="_blank" rel="noopener noreferrer" class="link" style="padding:0;min-height:auto;">
                  View posting ↗
                </a>
                <span *ngIf="!selectedDetail.jobLink" class="muted">None</span>
              </dd>
            </div>
          </dl>

          <!-- Notes section -->
          <div class="card panel" style="padding:0.9rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
              <span class="section-title" style="margin-bottom:0;">Notes</span>
              <button class="link" style="padding:0;min-height:auto;font-size:0.8125rem;" (click)="saveNotes()">Save notes</button>
            </div>
            <textarea [(ngModel)]="detailNotes"
                      placeholder="Add recruiter contact, panel rounds, preparation notes..."
                      rows="3"
                      style="font-size:0.875rem;line-height:1.5;"></textarea>
          </div>

          <!-- Job Description -->
          <div class="card panel" style="padding:0.9rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
              <span class="section-title" style="margin-bottom:0;">Job Description</span>
              <button class="btn btn-primary" style="min-height:32px;padding:0.2rem 0.65rem;font-size:0.8125rem;" (click)="checkReadiness(selectedDetail)">
                🎯 Check Readiness
              </button>
            </div>
            <p *ngIf="selectedDetail.jdText" style="font-size:0.875rem;line-height:1.6;color:var(--text-2);white-space:pre-wrap;max-height:220px;overflow-y:auto;background:var(--surface-2);padding:0.75rem;border-radius:8px;">
              {{ selectedDetail.jdText }}
            </p>
            <p *ngIf="!selectedDetail.jdText" class="muted" style="font-size:0.875rem;">
              No job description saved. Add one to enable AI readiness gap analysis.
            </p>
          </div>

          <!-- Status Transition History -->
          <div class="card panel" style="padding:0.9rem;">
            <span class="section-title">Status History</span>
            <div *ngIf="statusHistory.length === 0" class="muted" style="font-size:0.8125rem;padding:0.5rem 0;">
              No history recorded.
            </div>
            <ul *ngIf="statusHistory.length > 0" class="timeline" style="list-style:none;padding:0;margin:0.5rem 0 0;display:flex;flex-direction:column;gap:0.6rem;">
              <li *ngFor="let h of statusHistory" style="display:flex;align-items:center;gap:0.6rem;font-size:0.875rem;">
                <span class="tl-dot dot" [class]="'s-' + h.toStatus.toLowerCase()"></span>
                <span style="font-weight:600;">{{ h.fromStatus }} → {{ h.toStatus }}</span>
                <span class="muted" style="font-size:0.75rem;margin-left:auto;">{{ h.changedAt | date:'medium' }}</span>
              </li>
            </ul>
          </div>

        </div>

        <footer class="sheet-foot">
          <button class="btn block" (click)="closeDetail()">Close</button>
        </footer>
      </aside>

    </div>
  `
})
export class ApplicationListComponent implements OnInit, OnDestroy {
  private applicationService = inject(ApplicationService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private appUpdatedListener = () => this.loadApplications();
  private appCreatedListener = (e: any) => {
    this.loadApplications();
  };

  applications: ApplicationSummary[] = [];
  isLoading = true;
  viewMode: 'list' | 'board' = 'list';
  selectedFilter = 'ALL';
  searchQuery = '';
  sortBy = 'recent';
  mobileSearchOpen = false;

  selectedDetail: ApplicationDetail | null = null;
  statusHistory: ApplicationStatusHistory[] = [];
  detailNotes = '';

  draggedJob: ApplicationSummary | null = null;

  tabs = [
    { key: 'ALL', label: 'All' },
    { key: 'APPLIED', label: 'Applied' },
    { key: 'INTERVIEWING', label: 'Interviewing' },
    { key: 'OFFER', label: 'Offers' },
    { key: 'REJECTED', label: 'Rejected' },
    { key: 'WITHDRAWN', label: 'Withdrawn' }
  ];

  boardColumns = [
    { status: 'APPLIED' as ApplicationStatus, label: 'Applied' },
    { status: 'INTERVIEWING' as ApplicationStatus, label: 'Interviewing' },
    { status: 'OFFER' as ApplicationStatus, label: 'Offer' },
    { status: 'REJECTED' as ApplicationStatus, label: 'Rejected' },
    { status: 'WITHDRAWN' as ApplicationStatus, label: 'Withdrawn' }
  ];

  get filteredApplications(): ApplicationSummary[] {
    let list = this.applications;

    if (this.selectedFilter !== 'ALL') {
      list = list.filter(a => a.status === this.selectedFilter);
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(a =>
        a.company.toLowerCase().includes(q) ||
        a.roleTitle.toLowerCase().includes(q)
      );
    }

    // Sort
    return list.slice().sort((a, b) => {
      if (this.sortBy === 'company') {
        return a.company.localeCompare(b.company);
      } else if (this.sortBy === 'applied') {
        return new Date(b.appliedDate).getTime() - new Date(a.appliedDate).getTime();
      } else if (this.sortBy === 'followup') {
        return (a.followUpDate || '9999').localeCompare(b.followUpDate || '9999');
      }
      return 0; // recent (default from API)
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['status']) {
        this.selectedFilter = params['status'].toUpperCase();
      }
      if (params['open']) {
        this.openDetail(params['open']);
      }
    });

    this.loadApplications();

    window.addEventListener('trackify:application-updated', this.appUpdatedListener);
    window.addEventListener('trackify:application-created', this.appCreatedListener);
  }

  ngOnDestroy(): void {
    window.removeEventListener('trackify:application-updated', this.appUpdatedListener);
    window.removeEventListener('trackify:application-created', this.appCreatedListener);
  }

  loadApplications(): void {
    this.isLoading = true;
    this.applicationService.list(0, 100).subscribe({
      next: (res) => {
        this.isLoading = false;
        this.applications = res.content || [];
      },
      error: () => {
        this.isLoading = false;
        this.toast.show('Failed to load applications');
      }
    });
  }

  getTabCount(statusKey: string): number {
    if (statusKey === 'ALL') return this.applications.length;
    return this.applications.filter(a => a.status === statusKey).length;
  }

  setFilter(filter: string): void {
    this.selectedFilter = filter;
  }

  onSearchChange(): void {}
  onSortChange(): void {}

  toggleMobileSearch(): void {
    this.mobileSearchOpen = !this.mobileSearchOpen;
  }

  exportCsv(): void {
    this.applicationService.exportCsv().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `trackify-applications-${new Date().toISOString().substring(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.toast.show('Applications exported');
      },
      error: () => this.toast.show('Failed to export CSV')
    });
  }

  openNewApp(): void {
    window.dispatchEvent(new CustomEvent('trackify:new-app'));
  }

  openDetail(id: string): void {
    this.applicationService.getById(id).subscribe({
      next: (detail) => {
        this.selectedDetail = detail;
        this.detailNotes = detail.notes || '';
        this.loadHistory(id);
      },
      error: () => {
        this.toast.show('Failed to load application details');
      }
    });
  }

  closeDetail(): void {
    this.selectedDetail = null;
    this.statusHistory = [];
  }

  loadHistory(id: string): void {
    this.applicationService.getHistory(id).subscribe({
      next: (hist) => {
        this.statusHistory = hist || [];
      },
      error: () => {}
    });
  }

  changeDetailStatus(newStatus: string): void {
    if (!this.selectedDetail || this.selectedDetail.status === newStatus) return;
    const oldStatus = this.selectedDetail.status;

    this.applicationService.updateStatus(this.selectedDetail.id, {
      status: newStatus as ApplicationStatus,
      version: this.selectedDetail.version
    }).subscribe({
      next: (updated) => {
        this.selectedDetail = updated;
        const idx = this.applications.findIndex(a => a.id === updated.id);
        if (idx !== -1) {
          this.applications[idx] = updated;
        }
        this.loadHistory(updated.id);
        this.toast.show(`Moved to ${newStatus}`);
      },
      error: (err) => {
        this.toast.show(err.error?.detail || 'Status transition not allowed');
      }
    });
  }

  onCardStatusChange(app: ApplicationSummary, event: any): void {
    const newStatus = event.target.value as ApplicationStatus;
    if (app.status === newStatus) return;

    this.applicationService.updateStatus(app.id, {
      status: newStatus,
      version: app.version
    }).subscribe({
      next: (updated) => {
        const idx = this.applications.findIndex(a => a.id === updated.id);
        if (idx !== -1) {
          this.applications[idx] = updated;
        }
        this.toast.show(`Moved ${app.company} to ${newStatus}`);
      },
      error: (err) => {
        event.target.value = app.status; // Revert
        this.toast.show(err.error?.detail || 'Status change not allowed');
      }
    });
  }

  onDetailFollowUpChange(event: any): void {
    if (!this.selectedDetail) return;
    const dateVal = event.target.value;

    this.applicationService.update(this.selectedDetail.id, {
      company: this.selectedDetail.company,
      roleTitle: this.selectedDetail.roleTitle,
      jdText: this.selectedDetail.jdText,
      appliedDate: this.selectedDetail.appliedDate,
      source: this.selectedDetail.source,
      followUpDate: dateVal ? dateVal : null,
      location: this.selectedDetail.location,
      salary: this.selectedDetail.salary,
      jobLink: this.selectedDetail.jobLink,
      notes: this.detailNotes,
      version: this.selectedDetail.version
    }).subscribe({
      next: (up) => {
        this.selectedDetail = up;
        this.toast.show('Follow-up date updated');
      },
      error: (err) => {
        this.toast.show(err.error?.detail || 'Invalid follow-up date');
      }
    });
  }

  saveNotes(): void {
    if (!this.selectedDetail) return;
    this.applicationService.update(this.selectedDetail.id, {
      company: this.selectedDetail.company,
      roleTitle: this.selectedDetail.roleTitle,
      jdText: this.selectedDetail.jdText,
      appliedDate: this.selectedDetail.appliedDate,
      source: this.selectedDetail.source,
      followUpDate: this.selectedDetail.followUpDate,
      location: this.selectedDetail.location,
      salary: this.selectedDetail.salary,
      jobLink: this.selectedDetail.jobLink,
      notes: this.detailNotes,
      version: this.selectedDetail.version
    }).subscribe({
      next: (up) => {
        this.selectedDetail = up;
        this.toast.show('Notes saved');
      },
      error: () => {
        this.toast.show('Failed to save notes');
      }
    });
  }

  deleteSelectedApp(): void {
    if (!this.selectedDetail) return;
    const appId = this.selectedDetail.id;
    const company = this.selectedDetail.company;

    this.applicationService.delete(appId).subscribe({
      next: () => {
        this.closeDetail();
        this.applications = this.applications.filter(a => a.id !== appId);
        
        // 5-second Undo Toast
        this.toast.show(`Application for ${company} deleted`, 'Undo', () => {
          this.applicationService.restore(appId).subscribe({
            next: (restored) => {
              this.applications.unshift(restored);
              this.toast.show(`Restored ${company}`);
            },
            error: () => {
              this.toast.show('Failed to restore application');
            }
          });
        });
      },
      error: () => {
        this.toast.show('Failed to delete application');
      }
    });
  }

  checkReadiness(app: ApplicationDetail): void {
    this.router.navigate(['/readiness']);
  }

  // ---- Helper flags ----
  isFollowUpDue(app: ApplicationSummary): boolean {
    if (!app.followUpDate) return false;
    return new Date(app.followUpDate) <= new Date();
  }

  isStale(app: ApplicationSummary): boolean {
    if (app.status === 'REJECTED' || app.status === 'WITHDRAWN' || app.status === 'OFFER') return false;
    if (!app.updatedAt) return false;
    const diff = (Date.now() - new Date(app.updatedAt).getTime()) / 86400000;
    return diff >= 14;
  }

  // ---- Mobile Touch Swipe ----
  private touchStartX = 0;
  private touchCurrentEl: HTMLElement | null = null;

  onTouchStart(e: TouchEvent, app: ApplicationSummary): void {
    this.touchStartX = e.touches[0].clientX;
    this.touchCurrentEl = (e.currentTarget as HTMLElement).querySelector('.job') as HTMLElement;
  }

  onTouchMove(e: TouchEvent): void {
    if (!this.touchCurrentEl) return;
    const dx = e.touches[0].clientX - this.touchStartX;
    this.touchCurrentEl.style.transform = `translateX(${dx}px)`;
    const parent = this.touchCurrentEl.closest('.swipe') as HTMLElement;
    if (parent) {
      const leftBg = parent.querySelector('.swipe-bg.left') as HTMLElement;
      const rightBg = parent.querySelector('.swipe-bg.right') as HTMLElement;
      if (leftBg) leftBg.style.opacity = dx < -30 ? String(Math.min(1, (-dx - 30) / 60)) : '0';
      if (rightBg) rightBg.style.opacity = dx > 30 ? String(Math.min(1, (dx - 30) / 60)) : '0';
    }
  }

  onTouchEnd(e: TouchEvent, app: ApplicationSummary): void {
    if (!this.touchCurrentEl) return;
    const dx = e.changedTouches[0].clientX - this.touchStartX;
    this.touchCurrentEl.style.transform = '';
    this.touchCurrentEl.style.transition = '';
    const parent = this.touchCurrentEl.closest('.swipe') as HTMLElement;
    if (parent) {
      const leftBg = parent.querySelector('.swipe-bg.left') as HTMLElement;
      const rightBg = parent.querySelector('.swipe-bg.right') as HTMLElement;
      if (leftBg) leftBg.style.opacity = '0';
      if (rightBg) rightBg.style.opacity = '0';
    }

    if (dx < -80) {
      // Swipe left → reject
      this.applicationService.updateStatus(app.id, { status: 'REJECTED', version: app.version }).subscribe({
        next: (updated) => {
          const idx = this.applications.findIndex(a => a.id === updated.id);
          if (idx !== -1) this.applications[idx] = updated;
          this.toast.show(`${app.company} → Rejected`, 'Undo', () => {
            this.applicationService.updateStatus(app.id, { status: app.status, version: updated.version }).subscribe({
              next: (r) => { const i2 = this.applications.findIndex(a => a.id === r.id); if (i2 !== -1) this.applications[i2] = r; }
            });
          });
        },
        error: (err) => this.toast.show(err.error?.detail || 'Cannot reject')
      });
    } else if (dx > 80) {
      // Swipe right → advance to next status
      const order: ApplicationStatus[] = ['APPLIED', 'INTERVIEWING', 'OFFER'];
      const idx = order.indexOf(app.status as ApplicationStatus);
      const next = idx !== -1 && idx < order.length - 1 ? order[idx + 1] : null;
      if (next) {
        this.applicationService.updateStatus(app.id, { status: next, version: app.version }).subscribe({
          next: (updated) => {
            const i = this.applications.findIndex(a => a.id === updated.id);
            if (i !== -1) this.applications[i] = updated;
            this.toast.show(`${app.company} → ${next}`);
          },
          error: (err) => this.toast.show(err.error?.detail || 'Cannot advance')
        });
      }
    }
    this.touchCurrentEl = null;
  }

  // ---- Kanban Board Drag & Drop ----
  getBoardColumnApps(status: ApplicationStatus): ApplicationSummary[] {
    return this.filteredApplications.filter(a => a.status === status);
  }

  onDragStart(event: DragEvent, job: ApplicationSummary): void {
    this.draggedJob = job;
    event.dataTransfer?.setData('text/plain', job.id);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent, targetStatus: ApplicationStatus): void {
    event.preventDefault();
    if (!this.draggedJob || this.draggedJob.status === targetStatus) return;

    const job = this.draggedJob;
    this.draggedJob = null;

    this.applicationService.updateStatus(job.id, {
      status: targetStatus,
      version: job.version
    }).subscribe({
      next: (updated) => {
        const idx = this.applications.findIndex(a => a.id === updated.id);
        if (idx !== -1) {
          this.applications[idx] = updated;
        }
        this.toast.show(`Moved ${job.company} to ${targetStatus}`);
      },
      error: (err) => {
        this.toast.show(err.error?.detail || 'Status transition not allowed');
      }
    });
  }
}
