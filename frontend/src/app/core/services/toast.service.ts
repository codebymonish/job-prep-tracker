import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Toast {
  id: string;
  message: string;
  actionLabel?: string;
  actionFn?: () => void;
  timer?: any;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toastsSubject = new BehaviorSubject<Toast[]>([]);
  public toasts$ = this.toastsSubject.asObservable();

  show(message: string, actionLabel?: string, actionFn?: () => void, durationMs = 4000): void {
    const id = Math.random().toString(36).substring(2, 9);
    const toast: Toast = { id, message, actionLabel, actionFn };

    toast.timer = setTimeout(() => {
      this.dismiss(id);
    }, actionLabel ? 5500 : durationMs);

    this.toastsSubject.next([...this.toastsSubject.value, toast]);
  }

  dismiss(id: string): void {
    const current = this.toastsSubject.value;
    const toast = current.find(t => t.id === id);
    if (toast?.timer) {
      clearTimeout(toast.timer);
    }
    this.toastsSubject.next(current.filter(t => t.id !== id));
  }

  triggerAction(toast: Toast): void {
    if (toast.actionFn) {
      toast.actionFn();
    }
    this.dismiss(toast.id);
  }
}
