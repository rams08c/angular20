import { Injectable, signal } from '@angular/core';

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
  persistent?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private notificationsSignal = signal<Notification[]>([]);

  readonly notifications = this.notificationsSignal.asReadonly();

  showSuccess(message: string, duration = 5000): void {
    this.addNotification('success', message, duration);
  }

  showError(message: string, persistent = false): void {
    this.addNotification('error', message, persistent ? 0 : 10000, persistent);
  }

  showWarning(message: string, duration = 7000): void {
    this.addNotification('warning', message, duration);
  }

  showInfo(message: string, duration = 5000): void {
    this.addNotification('info', message, duration);
  }

  private addNotification(
    type: Notification['type'],
    message: string,
    duration = 5000,
    persistent = false
  ): void {
    const notification: Notification = {
      id: this.generateId(),
      type,
      message,
      duration,
      persistent,
    };

    this.notificationsSignal.update((notifications) => [
      ...notifications,
      notification,
    ]);

    if (!persistent && duration > 0) {
      setTimeout(() => {
        this.removeNotification(notification.id);
      }, duration);
    }
  }

  removeNotification(id: string): void {
    this.notificationsSignal.update((notifications) =>
      notifications.filter((notification) => notification.id !== id)
    );
  }

  clearAll(): void {
    this.notificationsSignal.set([]);
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}
