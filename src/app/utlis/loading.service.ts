import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class LoadingService {
  private loadingSignal = signal<boolean>(false);
  private loadingCounter = 0;

  readonly isLoading = this.loadingSignal.asReadonly();

  setLoading(loading: boolean): void {
    if (loading) {
      this.loadingCounter++;
    } else {
      this.loadingCounter = Math.max(0, this.loadingCounter - 1);
    }

    this.loadingSignal.set(this.loadingCounter > 0);
  }

  forceSetLoading(loading: boolean): void {
    this.loadingCounter = loading ? 1 : 0;
    this.loadingSignal.set(loading);
  }
}
