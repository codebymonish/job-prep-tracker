import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardResponse, DashboardFollowUpItem, DashboardNeedsAttentionItem, DashboardRecentActivityItem, DashboardDayChartItem } from '../../core/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="page" id="page-dashboard">
      
      <!-- Page Header -->
      <header class="page-head">
        <div>
          <h1 id="greet">{{ greeting }}<span *ngIf="userName">, {{ userName }}</span></h1>
          <p class="sub">Here's what needs your attention today.</p>
        </div>
        <div class="head-actions">
          <button id="dashboard-new-app-btn" class="btn btn-primary desk-only" data-tour="new" (click)="openNewApp()">
            <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            New application
          </button>
        </div>
      </header>

      <!-- Skeleton loading -->
      <div *ngIf="isLoading" style="display:flex;flex-direction:column;gap:1rem;">
        <div class="skel" style="height:100px;border-radius:12px;"></div>
        <div class="skel" style="height:160px;border-radius:12px;"></div>
      </div>

      <!-- Error banner -->
      <div *ngIf="!isLoading && errorMessage" class="card panel" style="border-left:4px solid var(--rejected);margin-bottom:1.5rem;display:flex;justify-content:space-between;align-items:center;">
        <span>{{ errorMessage }}</span>
        <button class="btn" (click)="loadDashboard()">Retry</button>
      </div>

      <div *ngIf="!isLoading && !errorMessage">
        
        <!-- First-Run Card (When 0 applications) -->
        <div *ngIf="dashboard?.total === 0" class="card panel first-run" style="margin-bottom:1.5rem;background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 10%,var(--surface)),var(--surface));border:1px solid color-mix(in srgb,var(--accent) 30%,var(--border));">
          <h2>Welcome to Trackify</h2>
          <p class="sub" style="margin-top:0.5rem;">Let's track your first application. It takes about a minute.</p>
          <ol class="guide-steps">
            <li><b>Add a job.</b> Click New application, or the + button on your phone. Enter the company and role.</li>
            <li><b>Paste the job description.</b> Copy the posting. It stays saved even after the posting is taken down.</li>
            <li><b>Choose where you applied.</b> Pick LinkedIn, Naukri or another source, and the date you applied.</li>
            <li><b>Move it along.</b> Change status to Interviewing, Offer, Rejected or Withdrawn as things change.</li>
          </ol>
          <div class="guide-actions">
            <button class="btn btn-primary" (click)="openNewApp()">
              <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
              Add my first application
            </button>
            <button class="btn" (click)="startTour()">Take 1-minute tour</button>
          </div>
        </div>

        <!-- Top row: Follow-up & Needs Attention (matches prototype layout) -->
        <div class="dash-grid top" style="margin-bottom:1rem;">
          
          <!-- Follow-ups Due -->
          <div class="card panel">
            <h3 class="section-title">Follow up</h3>
            <div *ngIf="followUps.length === 0" class="muted" style="font-size:0.875rem;padding:0.5rem 0;">
              No follow-ups due. You're caught up!
            </div>
            <div *ngFor="let item of followUps; let i = index" class="row" [style.--i]="i" (click)="goToApp(item.id)">
              <div>
                <div class="row-title">{{ item.company }}</div>
                <div class="row-sub">{{ item.roleTitle }}</div>
              </div>
              <div class="row-note warn">{{ item.followUpDate | date:'MMM d' }}</div>
            </div>
          </div>

          <!-- Needs Attention -->
          <div class="card panel">
            <h3 class="section-title">Needs attention</h3>
            <div *ngIf="needsAttention.length === 0" class="muted" style="font-size:0.875rem;padding:0.5rem 0;">
              No applications quiet for 14+ days.
            </div>
            <div *ngFor="let item of needsAttention; let i = index" class="row" [style.--i]="i" (click)="goToApp(item.id)">
              <div>
                <div class="row-title">{{ item.company }}</div>
                <div class="row-sub">{{ item.roleTitle }}</div>
              </div>
              <div class="row-note">{{ item.daysQuiet }}d quiet</div>
            </div>
          </div>

        </div>

        <!-- Stat Tiles -->
        <div class="tiles">
          <div class="card tile s-applied" [style.--i]="0" (click)="filterApps('APPLIED')">
            <div class="tl-top"><span class="dot"></span><span class="lbl">Applied</span></div>
            <div class="num">{{ dashboard?.applied || 0 }}</div>
          </div>
          <div class="card tile s-interviewing" [style.--i]="1" (click)="filterApps('INTERVIEWING')">
            <div class="tl-top"><span class="dot"></span><span class="lbl">Interviewing</span></div>
            <div class="num">{{ dashboard?.interviewing || 0 }}</div>
          </div>
          <div class="card tile s-offer" [style.--i]="2" (click)="filterApps('OFFER')">
            <div class="tl-top"><span class="dot"></span><span class="lbl">Offers</span></div>
            <div class="num">{{ dashboard?.offers || 0 }}</div>
          </div>
          <div class="card tile s-rejected" [style.--i]="3" (click)="filterApps('REJECTED')">
            <div class="tl-top"><span class="dot"></span><span class="lbl">Rejected</span></div>
            <div class="num">{{ dashboard?.rejected || 0 }}</div>
          </div>
          <div class="card tile s-withdrawn" [style.--i]="4" (click)="filterApps('WITHDRAWN')">
            <div class="tl-top"><span class="dot"></span><span class="lbl">Withdrawn</span></div>
            <div class="num">{{ dashboard?.withdrawn || 0 }}</div>
          </div>
          <div class="card tile t-active" [style.--i]="5" (click)="filterApps('ALL')">
            <div class="tl-top"><span class="dot" style="--c:var(--text-2)"></span><span class="lbl">Total</span></div>
            <div class="num" style="--c:var(--text)">{{ dashboard?.total || 0 }}</div>
          </div>
        </div>

        <!-- Pipeline Stack -->
        <div *ngIf="(dashboard?.total || 0) > 0" class="card panel mt">
          <h3 class="section-title">Pipeline</h3>
          <div class="stack">
            <button *ngIf="(dashboard?.applied || 0) > 0" class="s-applied" [style.flex]="dashboard!.applied" (click)="filterApps('APPLIED')" title="Applied: {{dashboard!.applied}}"></button>
            <button *ngIf="(dashboard?.interviewing || 0) > 0" class="s-interviewing" [style.flex]="dashboard!.interviewing" (click)="filterApps('INTERVIEWING')" title="Interviewing: {{dashboard!.interviewing}}"></button>
            <button *ngIf="(dashboard?.offers || 0) > 0" class="s-offer" [style.flex]="dashboard!.offers" (click)="filterApps('OFFER')" title="Offers: {{dashboard!.offers}}"></button>
            <button *ngIf="(dashboard?.rejected || 0) > 0" class="s-rejected" [style.flex]="dashboard!.rejected" (click)="filterApps('REJECTED')" title="Rejected: {{dashboard!.rejected}}"></button>
            <button *ngIf="(dashboard?.withdrawn || 0) > 0" class="s-withdrawn" [style.flex]="dashboard!.withdrawn" (click)="filterApps('WITHDRAWN')" title="Withdrawn: {{dashboard!.withdrawn}}"></button>
          </div>
          <div class="legend">
            <button class="s-applied" (click)="filterApps('APPLIED')"><span class="dot"></span>Applied <b>{{ dashboard?.applied || 0 }}</b></button>
            <button class="s-interviewing" (click)="filterApps('INTERVIEWING')"><span class="dot"></span>Interviewing <b>{{ dashboard?.interviewing || 0 }}</b></button>
            <button *ngIf="(dashboard?.offers || 0) > 0" class="s-offer" (click)="filterApps('OFFER')"><span class="dot"></span>Offers <b>{{ dashboard?.offers || 0 }}</b></button>
            <button *ngIf="(dashboard?.rejected || 0) > 0" class="s-rejected" (click)="filterApps('REJECTED')"><span class="dot"></span>Rejected <b>{{ dashboard?.rejected || 0 }}</b></button>
          </div>
        </div>

        <!-- Bottom row: 7-day bars & Recent activity -->
        <div class="dash-grid" style="margin-top:1rem;">

          <!-- 7-Day Activity Chart -->
          <div class="card panel">
            <h3 class="section-title">Last 7 days</h3>
            <div class="rate">
              <b>{{ totalLast7 }}</b>
              <span class="muted">updates this week</span>
            </div>
            <div class="bars">
              <div *ngFor="let day of chartDays" class="b">
                <i [style.height]="getBarHeight(day.count)" [title]="day.count + ' on ' + day.date"></i>
              </div>
            </div>
            <div class="bar-labels">
              <span *ngFor="let day of chartDays">
                {{ day.dayOfWeek }}<br><b *ngIf="day.count > 0">{{ day.count }}</b>
              </span>
            </div>
          </div>

          <!-- Recent Activity -->
          <div class="card panel">
            <h3 class="section-title">Recent activity</h3>
            <div *ngIf="recentActivity.length === 0" class="muted" style="font-size:0.875rem;padding:0.5rem 0;">
              No recent activity yet.
            </div>
            <div *ngFor="let act of recentActivity; let i = index" class="act" [style.--i]="i" [class]="'s-' + act.toStatus.toLowerCase()">
              <span class="dot"></span>
              <div class="grow">
                <div style="font-size:0.875rem;font-weight:600;">{{ act.company }}</div>
                <div class="muted" style="font-size:0.8125rem;">→ {{ act.toStatus | titlecase }}</div>
              </div>
              <div class="muted" style="font-size:0.75rem;white-space:nowrap;">{{ act.changedAt | date:'MMM d' }}</div>
            </div>
          </div>

        </div>

      </div>

    </div>
  `
})
export class DashboardComponent implements OnInit, OnDestroy {
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private router = inject(Router);

  isLoading = true;
  errorMessage = '';
  dashboard: DashboardResponse | null = null;
  userName = '';
  greeting = 'Good morning';

  private appUpdatedListener = () => this.loadDashboard();
  private appCreatedListener = () => this.loadDashboard();
  get followUps(): DashboardFollowUpItem[] {
    return this.dashboard?.followUps || [];
  }

  get needsAttention(): DashboardNeedsAttentionItem[] {
    return this.dashboard?.needsAttention || [];
  }

  get recentActivity(): DashboardRecentActivityItem[] {
    return this.dashboard?.recentActivity || [];
  }

  get chartDays(): DashboardDayChartItem[] {
    return this.dashboard?.last7DaysChart || [];
  }

  get totalLast7(): number {
    return (this.dashboard?.last7DaysChart || []).reduce((sum, d) => sum + d.count, 0);
  }

  ngOnInit(): void {
    this.calculateGreeting();
    this.loadUserProfile();
    this.loadDashboard();
    window.addEventListener('trackify:application-updated', this.appUpdatedListener);
    window.addEventListener('trackify:application-created', this.appCreatedListener);
  }

  ngOnDestroy(): void {
    window.removeEventListener('trackify:application-updated', this.appUpdatedListener);
    window.removeEventListener('trackify:application-created', this.appCreatedListener);
  }

  calculateGreeting(): void {
    const hour = new Date().getHours();
    if (hour < 12) {
      this.greeting = 'Good morning';
    } else if (hour < 17) {
      this.greeting = 'Good afternoon';
    } else {
      this.greeting = 'Good evening';
    }
  }

  loadUserProfile(): void {
    this.authService.getMe().subscribe({
      next: (me) => {
        this.userName = me.name ? me.name.split(' ')[0] : '';
        if (!me.tourCompleted) {
          // Trigger welcome tour on first sign-in
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('trackify:start-tour'));
          }, 600);
        }
      },
      error: () => {}
    });
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.dashboardService.getDashboard().subscribe({
      next: (data) => {
        this.isLoading = false;
        this.dashboard = data;
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Failed to load dashboard metrics. Please try again.';
      }
    });
  }

  getBarHeight(count: number): string {
    if (!count || count === 0) return '4px';
    const max = Math.max(...(this.dashboard?.last7DaysChart?.map(d => d.count) || [1]));
    const pct = Math.min(100, Math.max(12, Math.round((count / max) * 100)));
    return `${pct}%`;
  }

  filterApps(status: string): void {
    this.router.navigate(['/applications'], { queryParams: { status } });
  }

  goToApp(id: string): void {
    this.router.navigate(['/applications'], { queryParams: { open: id } });
  }

  openNewApp(): void {
    window.dispatchEvent(new CustomEvent('trackify:new-app'));
  }

  startTour(): void {
    window.dispatchEvent(new CustomEvent('trackify:start-tour'));
  }
}
