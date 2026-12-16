import { Component, inject, OnInit, OnDestroy, HostListener } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, filter } from 'rxjs/operators';
import { AuthStateService } from './core/services/auth-state.service';
import { AuthService } from './core/services/auth.service';
import { ThemeService, ThemeMode } from './core/services/theme.service';
import { ToastService, Toast } from './core/services/toast.service';
import { ApplicationService } from './core/services/application.service';
import {
  ApplicationDetail,
  ApplicationStatus,
  ApplicationStatusHistory,
  CreateApplicationRequest,
  UpdateApplicationRequest
} from './core/models/application.model';

export interface TourStep {
  page: string;
  title: string;
  text: string;
}

export interface PaletteItem {
  label: string;
  hint?: string;
  run: () => void;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    CommonModule,
    FormsModule
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit, OnDestroy {
  private authState = inject(AuthStateService);
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private toastService = inject(ToastService);
  private applicationService = inject(ApplicationService);
  private router = inject(Router);

  isAuthenticated = false;

  isAuthRoute = false;
  userName = '';
  userInitials = 'ME';
  currentTheme: ThemeMode = 'light';
  currentTopTitle = 'Dashboard';

  // Sheet / Drawer state
  showSheet = false;
  sheetKind: 'form' | 'detail' = 'form';
  sheetTitle = 'New application';
  editingAppId: string | null = null;
  editingAppVersion: number = 0;
  selectedApp: ApplicationDetail | null = null;
  appHistory: ApplicationStatusHistory[] = [];

  // Form fields
  formCompany = '';
  formRole = '';
  formSource = 'LinkedIn';
  formStatus = 'applied';
  formApplied = '';
  formFollowUp = '';
  formLocation = '';
  formSalary = '';
  formLink = '';
  formJd = '';
  formNotes = '';

  formCompanyError = '';
  formRoleError = '';
  duplicateWarning = false;
  isSavingForm = false;

  readonly sources = [
    'LinkedIn',
    'Naukri',
    'Indeed',
    'Monster',
    'Glassdoor',
    'Foundit',
    'Wellfound',
    'Referral',
    'Company site',
    'Other'
  ];

  readonly statuses = ['applied', 'interviewing', 'offer', 'rejected', 'withdrawn'];
  readonly statusLabels: Record<string, string> = {
    applied: 'Applied',
    interviewing: 'Interviewing',
    offer: 'Offer',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn'
  };

  private duplicateCheck$ = new Subject<{ company: string; role: string }>();

  // Welcome Tour State (9 exact steps from prototype)
  showTour = false;
  tourIndex = 0;
  readonly tourSteps: TourStep[] = [
    {
      page: 'dashboard',
      title: 'Welcome to Trackify',
      text: 'A quick look at the main screens. It takes about a minute, and you can skip it at any time.'
    },
    {
      page: 'dashboard',
      title: 'Your dashboard',
      text: 'See follow-ups due, applications that have gone quiet, and your counts at a glance. The greeting changes with the time of day.'
    },
    {
      page: 'dashboard',
      title: 'Add an application',
      text: 'Tap New application here, or the + button at the bottom on your phone. Enter the company, role and job description.'
    },
    {
      page: 'applications',
      title: 'Find and sort your jobs',
      text: 'Filter by status, search, and sort. Tap any job to see its details, job description, timeline and readiness check.'
    },
    {
      page: 'applications',
      title: 'Move jobs along',
      text: 'Swipe a card right to move it forward, or left to reject it. On desktop, use the status menu on each card. Undo is always one tap away.'
    },
    {
      page: 'readiness',
      title: 'Check your readiness',
      text: 'Save your resume in Profile, then pick jobs here to see a score, the gaps and how to improve. These results are sample analysis for now.'
    },
    {
      page: 'profile',
      title: 'Your profile',
      text: 'Save your name, resume and the links to your job portal profiles. You can open each link from here.'
    },
    {
      page: 'settings',
      title: 'Settings',
      text: 'Choose a theme, text size and density. You can also change your password, replay this tour, or delete your account here.'
    },
    {
      page: 'dashboard',
      title: "You're all set",
      text: 'Start by adding your first application. You can replay this tour any time from Settings.'
    }
  ];

  // Command Palette State (Ctrl+K)
  showCommandPalette = false;
  paletteQuery = '';
  filteredPaletteItems: PaletteItem[] = [];
  private allPaletteItems: PaletteItem[] = [];

  // Active Toasts
  activeToasts: Toast[] = [];

  // Readiness badge count (number of results in last analysis)
  readinessBadge = 0;

  private subscriptions: Subscription[] = [];
  private tourEventListener?: () => void;
  private newAppEventListener?: () => void;
  private openDetailEventListener?: (e: any) => void;

  ngOnInit(): void {
    this.currentTheme = this.themeService.currentTheme;
    this.formApplied = new Date().toISOString().substring(0, 10);

    // Sync body.authed for tabbar visibility and body.auth-route for auth pages
    this.syncBodyClasses();

    // Initialize auth
    this.authService.initializeAuth().subscribe();

    // Listen to route changes to update topbar title
    this.updateTopTitle(this.router.url);
    this.subscriptions.push(
      this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe((e) => {
          this.updateTopTitle(e.urlAfterRedirects);
        })
    );

    // Listen to auth state
    this.subscriptions.push(
      this.authState.state$.subscribe((s) => {
        const wasAuthed = this.isAuthenticated;
        this.isAuthenticated = s.status === 'AUTHENTICATED';
        this.syncBodyClasses();
        if (this.isAuthenticated && !wasAuthed) {
          this.loadUserProfile();
          this.checkFirstRunTour();
        }
      })
    );

    // Listen to theme changes
    this.subscriptions.push(
      this.themeService.theme$.subscribe((t) => {
        this.currentTheme = t;
      })
    );

    // Listen to toast changes
    this.subscriptions.push(
      this.toastService.toasts$.subscribe((toasts) => {
        this.activeToasts = toasts;
      })
    );

    // Setup duplicate check debouncing
    this.subscriptions.push(
      this.duplicateCheck$
        .pipe(debounceTime(350))
        .subscribe(({ company, role }) => {
          if (company.trim().length >= 2 && role.trim().length >= 2) {
            this.applicationService.checkDuplicate(company, role).subscribe({
              next: (res) => {
                this.duplicateWarning = res.duplicate;
              },
              error: () => {
                this.duplicateWarning = false;
              }
            });
          } else {
            this.duplicateWarning = false;
          }
        })
    );

    // Setup command palette items
    this.initPalette();

    // Custom window events
    this.tourEventListener = () => this.startTour(true);
    this.newAppEventListener = () => this.openNewApp();
    this.openDetailEventListener = (e: CustomEvent) => {
      if (e.detail) {
        this.openDetail(e.detail);
      }
    };

    window.addEventListener('trackify:start-tour', this.tourEventListener);
    window.addEventListener('trackify:new-app', this.newAppEventListener);
    window.addEventListener('trackify:open-detail' as any, this.openDetailEventListener);

    // Restore readiness badge from session
    const savedBadge = sessionStorage.getItem('trackify-readiness-badge');
    if (savedBadge) this.readinessBadge = parseInt(savedBadge, 10) || 0;
    window.addEventListener('trackify:readiness-done', ((e: CustomEvent) => {
      this.readinessBadge = e.detail?.count || 0;
      sessionStorage.setItem('trackify-readiness-badge', String(this.readinessBadge));
    }) as EventListener);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    if (this.tourEventListener) {
      window.removeEventListener('trackify:start-tour', this.tourEventListener);
    }
    if (this.newAppEventListener) {
      window.removeEventListener('trackify:new-app', this.newAppEventListener);
    }
    if (this.openDetailEventListener) {
      window.removeEventListener('trackify:open-detail' as any, this.openDetailEventListener);
    }
  }

  private updateTopTitle(url: string): void {
    if (url.includes('/dashboard')) this.currentTopTitle = 'Dashboard';
    else if (url.includes('/applications')) this.currentTopTitle = 'Applications';
    else if (url.includes('/readiness')) this.currentTopTitle = 'Readiness';
    else if (url.includes('/profile')) this.currentTopTitle = 'Profile';
    else if (url.includes('/settings')) this.currentTopTitle = 'Settings';
    else this.currentTopTitle = 'Trackify';
    // Keep isAuthRoute in sync and update body.authed
    this.isAuthRoute = url.startsWith('/auth');
    this.syncBodyClasses();
  }

  private syncBodyClasses(): void {
    if (this.isAuthenticated && !this.isAuthRoute) {
      document.body.classList.add('authed');
    } else {
      document.body.classList.remove('authed');
    }
  }

  private loadUserProfile(): void {
    this.authService.getMe().subscribe({
      next: (me) => {
        this.userName = me.name || me.email || '';
        this.computeInitials(this.userName);
      },
      error: () => {
        this.userInitials = 'ME';
      }
    });
  }

  private computeInitials(name: string): void {
    const parts = (name || '').trim().split(/\s+/);
    if (parts.length >= 2 && parts[0] && parts[1]) {
      this.userInitials = (parts[0][0] + parts[1][0]).toUpperCase();
    } else if (parts.length === 1 && parts[0].length >= 2) {
      this.userInitials = parts[0].substring(0, 2).toUpperCase();
    } else if (parts.length === 1 && parts[0].length === 1) {
      this.userInitials = parts[0].toUpperCase();
    } else {
      this.userInitials = 'ME';
    }
  }

  private checkFirstRunTour(): void {
    const tourDone = localStorage.getItem('trackify-tour-completed');
    if (!tourDone) {
      setTimeout(() => {
        if (!localStorage.getItem('trackify-tour-completed')) {
          this.startTour(false);
        }
      }, 800);
    }
  }

  // ---- Drawer Controls ----
  openNewApp(): void {
    this.sheetKind = 'form';
    this.sheetTitle = 'New application';
    this.editingAppId = null;
    this.editingAppVersion = 0;
    this.selectedApp = null;
    this.duplicateWarning = false;
    this.formCompany = '';
    this.formRole = '';
    this.formSource = 'LinkedIn';
    this.formStatus = 'applied';
    this.formApplied = new Date().toISOString().substring(0, 10);
    this.formFollowUp = '';
    this.formLocation = '';
    this.formSalary = '';
    this.formLink = '';
    this.formJd = '';
    this.formNotes = '';
    this.formCompanyError = '';
    this.formRoleError = '';
    this.showSheet = true;
  }

  openDetail(id: string): void {
    this.sheetKind = 'detail';
    this.editingAppId = id;
    this.showSheet = true;
    this.applicationService.getById(id).subscribe({
      next: (app) => {
        this.selectedApp = app;
        this.sheetTitle = app.company;
        this.loadAppHistory(app.id);
      },
      error: () => {
        this.toastService.show('Failed to load application details');
        this.closeSheet();
      }
    });
  }

  private loadAppHistory(id: string): void {
    this.applicationService.getHistory(id).subscribe({
      next: (hist) => {
        this.appHistory = hist;
      },
      error: () => {
        this.appHistory = [];
      }
    });
  }

  editCurrentApp(): void {
    if (!this.selectedApp) return;
    this.sheetKind = 'form';
    this.sheetTitle = 'Edit application';
    this.editingAppId = this.selectedApp.id;
    this.editingAppVersion = this.selectedApp.version;
    this.formCompany = this.selectedApp.company;
    this.formRole = this.selectedApp.roleTitle;
    this.formSource = this.selectedApp.source || 'LinkedIn';
    this.formStatus = this.selectedApp.status.toLowerCase();
    this.formApplied = this.selectedApp.appliedDate || '';
    this.formFollowUp = this.selectedApp.followUpDate || '';
    this.formLocation = this.selectedApp.location || '';
    this.formSalary = this.selectedApp.salary || '';
    this.formLink = this.selectedApp.jobLink || '';
    this.formJd = this.selectedApp.jdText || '';
    this.formNotes = this.selectedApp.notes || '';
    this.formCompanyError = '';
    this.formRoleError = '';
    this.duplicateWarning = false;
  }

  deleteCurrentApp(): void {
    if (!this.selectedApp) return;
    const appId = this.selectedApp.id;
    const company = this.selectedApp.company;
    this.applicationService.delete(appId).subscribe({
      next: () => {
        this.closeSheet();
        this.toastService.show(
          `Deleted application for ${company}`,
          'Undo',
          () => {
            this.applicationService.restore(appId).subscribe({
              next: () => {
                this.toastService.show('Application restored');
                window.dispatchEvent(new CustomEvent('trackify:application-updated'));
              }
            });
          },
          5000
        );
        window.dispatchEvent(new CustomEvent('trackify:application-updated'));
      },
      error: () => {
        this.toastService.show('Failed to delete application');
      }
    });
  }

  setStatus(id: string, status: string): void {
    this.applicationService.updateStatus(id, { status: status.toUpperCase() as ApplicationStatus, version: this.selectedApp ? this.selectedApp.version : 0 }).subscribe({
      next: (updated) => {
        this.selectedApp = updated;
        this.toastService.show(`Moved to ${this.statusLabels[status]}`);
        this.loadAppHistory(id);
        window.dispatchEvent(new CustomEvent('trackify:application-updated'));
      },
      error: () => {
        this.toastService.show('Failed to update status');
      }
    });
  }

  updateAppFollowUp(event: any): void {
    if (!this.selectedApp) return;
    const val = event.target.value;
    this.applicationService.update(this.selectedApp.id, {
      company: this.selectedApp.company,
      roleTitle: this.selectedApp.roleTitle,
      followUpDate: val || null,
      version: this.selectedApp.version
    }).subscribe({
      next: (res) => {
        this.selectedApp = res;
        this.toastService.show('Follow-up date updated');
        window.dispatchEvent(new CustomEvent('trackify:application-updated'));
      }
    });
  }

  updateAppNotes(event: any): void {
    if (!this.selectedApp) return;
    const val = event.target.value;
    if (val === this.selectedApp.notes) return;
    this.applicationService.update(this.selectedApp.id, {
      company: this.selectedApp.company,
      roleTitle: this.selectedApp.roleTitle,
      notes: val || null,
      version: this.selectedApp.version
    }).subscribe({
      next: (res) => {
        this.selectedApp = res;
        this.toastService.show('Notes saved');
        window.dispatchEvent(new CustomEvent('trackify:application-updated'));
      }
    });
  }

  checkReadiness(appId: string): void {
    this.closeSheet();
    this.router.navigate(['/readiness'], { queryParams: { pick: appId } });
  }

  closeSheet(): void {
    this.showSheet = false;
  }

  onCompanyOrRoleChange(): void {
    this.formCompanyError = this.formCompany ? '' : 'Company is required';
    this.formRoleError = this.formRole ? '' : 'Role is required';
    this.duplicateCheck$.next({
      company: this.formCompany,
      role: this.formRole
    });
  }

  saveFormJob(): void {
    const company = this.formCompany.trim();
    const role = this.formRole.trim();
    this.formCompanyError = company ? '' : 'Company is required';
    this.formRoleError = role ? '' : 'Role is required';
    if (!company || !role) {
      return;
    }

    if (this.formFollowUp && this.formFollowUp < this.formApplied) {
      this.toastService.show('Follow-up date cannot be earlier than applied date');
      return;
    }

    this.isSavingForm = true;

    if (this.editingAppId) {
      const updateReq: UpdateApplicationRequest = {
        company,
        roleTitle: role,
        appliedDate: this.formApplied || null,
        source: this.formSource || null,
        followUpDate: this.formFollowUp ? this.formFollowUp : null,
        location: this.formLocation.trim() || null,
        salary: this.formSalary.trim() || null,
        jobLink: this.formLink.trim() || null,
        jdText: this.formJd.trim() || null,
        notes: this.formNotes.trim() || null,
        version: this.editingAppVersion
      };
      this.applicationService.update(this.editingAppId, updateReq).subscribe({
        next: (res) => {
          this.isSavingForm = false;
          this.closeSheet();
          this.toastService.show(`Saved changes to ${res.company}`);
          window.dispatchEvent(new CustomEvent('trackify:application-updated'));
        },
        error: (err) => {
          this.isSavingForm = false;
          this.toastService.show(err.error?.message || 'Failed to update application');
        }
      });
    } else {
      const createReq: CreateApplicationRequest = {
        company,
        roleTitle: role,
        appliedDate: this.formApplied || null,
        source: this.formSource || null,
        followUpDate: this.formFollowUp ? this.formFollowUp : null,
        location: this.formLocation.trim() || null,
        salary: this.formSalary.trim() || null,
        jobLink: this.formLink.trim() || null,
        jdText: this.formJd.trim() || null,
        notes: this.formNotes.trim() || null
      };
      this.applicationService.create(createReq).subscribe({
        next: (created) => {
          this.isSavingForm = false;
          this.closeSheet();
          this.toastService.show(`Application for ${created.company} added`);
          window.dispatchEvent(new CustomEvent('trackify:application-created', { detail: created }));
          if (!this.router.url.includes('/applications')) {
            this.router.navigate(['/applications']);
          }
        },
        error: (err) => {
          this.isSavingForm = false;
          this.toastService.show(err.error?.message || 'Failed to save application');
        }
      });
    }
  }

  // ---- Theme & Logout ----
  setTheme(theme: ThemeMode): void {
    this.themeService.setTheme(theme);
    this.currentTheme = theme;
  }

  signOut(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.show('Signed out');
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.router.navigate(['/auth/login']);
      }
    });
  }

  // ---- Relative Time Helper ----
  getRelativeTime(dateStr?: string | null): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.round((now.getTime() - d.getTime()) / (1000 * 3600 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays}d ago`;
    const diffMonths = Math.round(diffDays / 30);
    return `${diffMonths}mo ago`;
  }

  // ---- Welcome Tour ----
  startTour(force = false): void {
    if (!force && localStorage.getItem('trackify-tour-completed')) {
      return;
    }
    this.tourIndex = 0;
    this.showTour = true;
    this.router.navigate(['/' + this.tourSteps[0].page]);
  }

  endTour(): void {
    this.showTour = false;
    localStorage.setItem('trackify-tour-completed', 'true');
    this.router.navigate(['/dashboard']);
  }

  tourNext(): void {
    if (this.tourIndex < this.tourSteps.length - 1) {
      this.tourIndex++;
      this.router.navigate(['/' + this.tourSteps[this.tourIndex].page]);
    } else {
      this.endTour();
    }
  }

  tourBack(): void {
    if (this.tourIndex > 0) {
      this.tourIndex--;
      this.router.navigate(['/' + this.tourSteps[this.tourIndex].page]);
    }
  }

  // ---- Command Palette ----
  private initPalette(): void {
    this.allPaletteItems = [
      { label: 'Go to Dashboard', run: () => this.router.navigate(['/dashboard']) },
      { label: 'Go to Applications', run: () => this.router.navigate(['/applications']) },
      { label: 'Go to Readiness', run: () => this.router.navigate(['/readiness']) },
      { label: 'Go to Profile', run: () => this.router.navigate(['/profile']) },
      { label: 'Go to Settings', run: () => this.router.navigate(['/settings']) },
      { label: 'New application', hint: 'N', run: () => this.openNewApp() },
      { label: 'Show all applications', run: () => this.router.navigate(['/applications'], { queryParams: { status: 'all' } }) },
      { label: 'Show Interviewing', run: () => this.router.navigate(['/applications'], { queryParams: { status: 'interviewing' } }) },
      { label: 'Show Offers', run: () => this.router.navigate(['/applications'], { queryParams: { status: 'offer' } }) },
      { label: 'Theme: Light', run: () => this.setTheme('light') },
      { label: 'Theme: Relaxed', run: () => this.setTheme('relaxed') },
      { label: 'Theme: Dark', run: () => this.setTheme('dark') },
      { label: 'Theme: System', run: () => this.setTheme('system') },
      { label: 'Export CSV', run: () => this.exportCsv() },
      { label: 'Sign out', run: () => this.signOut() }
    ];
    this.filteredPaletteItems = [...this.allPaletteItems];
  }

  openCommandPalette(): void {
    this.showCommandPalette = true;
    this.paletteQuery = '';
    this.filteredPaletteItems = [...this.allPaletteItems];
  }

  filterPalette(): void {
    const q = (this.paletteQuery || '').trim().toLowerCase();
    if (!q) {
      this.filteredPaletteItems = [...this.allPaletteItems];
    } else {
      this.filteredPaletteItems = this.allPaletteItems.filter((item) =>
        item.label.toLowerCase().includes(q)
      );
    }
  }

  runPaletteItem(item: PaletteItem): void {
    this.showCommandPalette = false;
    item.run();
  }

  private exportCsv(): void {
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
        this.toastService.show('Applications exported to CSV');
      },
      error: () => {
        this.toastService.show('Failed to export CSV');
      }
    });
  }

  triggerToastAction(t: Toast): void {
    this.toastService.triggerAction(t);
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (this.showTour) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.endTour();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.tourNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.tourBack();
      }
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.isAuthenticated) {
        if (this.showCommandPalette) {
          this.showCommandPalette = false;
        } else {
          this.openCommandPalette();
        }
      }
      return;
    }

    if (event.key === 'Escape') {
      if (this.showCommandPalette) {
        this.showCommandPalette = false;
        return;
      }
      if (this.showSheet) {
        this.closeSheet();
        return;
      }
    }

    if (!this.isAuthenticated) return;

    const target = event.target as HTMLElement;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
      return;
    }

    if ((event.key === 'n' || event.key === 'N') && !this.showSheet && !this.showCommandPalette) {
      event.preventDefault();
      this.openNewApp();
    }

    // Number keys 1-5 when in detail sheet to quickly change status
    if (this.showSheet && this.sheetKind === 'detail' && this.selectedApp && /^[1-5]$/.test(event.key)) {
      const idx = Number(event.key) - 1;
      const targetStatus = this.statuses[idx];
      if (targetStatus) {
        event.preventDefault();
        this.setStatus(this.selectedApp.id, targetStatus);
      }
    }
  }
}
