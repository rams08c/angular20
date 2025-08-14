// services/form-metadata.service.ts - Updated for Angular 19/20

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, retry, shareReplay } from 'rxjs/operators';
import { FormMetadata } from '../form-models/form-fields-models';
import { FORM_API } from '../app.constant';
import { map, tap } from 'rxjs/operators';
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: any[];
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class FormMetadataService {
  private readonly http = inject(HttpClient);

  // Cache for form metadata
  private readonly formCache = new Map<string, Observable<FormMetadata>>();
  private readonly formsListSubject = new BehaviorSubject<FormMetadata[]>([]);

  readonly formsList$ = this.formsListSubject.asObservable();

  getFormMetadata(formId: string, version?: string): Observable<any> {
    const cacheKey = `${formId}${version ? `_${version}` : ''}`;

    if (this.formCache.has(cacheKey)) {
      return this.formCache.get(cacheKey)!;
    }

    const params = version ? { version } : {};
    const request$ = this.http.get<any>(`${FORM_API}/${formId}`).pipe(
      retry(2),
      shareReplay(1),
      catchError(this.handleError),
      // Extract data from API response
      map((response) => response['data'] as FormMetadata)
    );

    this.formCache.set(cacheKey, request$);
    return request$;
  }

  getAllForms(
    page = 1,
    limit = 10,
    search?: string
  ): Observable<PaginatedResponse<FormMetadata>> {
    const params: any = { page: page.toString(), limit: limit.toString() };
    if (search) {
      params.search = search;
    }

    return this.http
      .get<PaginatedResponse<FormMetadata>>(FORM_API, { params })
      .pipe(
        retry(2),
        catchError(this.handleError),
        // Update the forms list subject
        tap((response) => {
          if (response.success && page === 1) {
            this.formsListSubject.next(response.data);
          }
        })
      );
  }

  createForm(
    formMetadata: Omit<FormMetadata, '_id' | 'createdAt' | 'updatedAt'>
  ): Observable<FormMetadata> {
    return this.http
      .post<ApiResponse<FormMetadata>>(FORM_API, formMetadata)
      .pipe(
        catchError(this.handleError),
        map((response) => response.data),
        // Clear cache and update forms list
        tap((createdForm) => {
          this.clearCache();
          const currentForms = this.formsListSubject.value;
          this.formsListSubject.next([createdForm, ...currentForms]);
        })
      );
  }

  updateForm(
    formId: string,
    formMetadata: Partial<FormMetadata>
  ): Observable<FormMetadata> {
    return this.http
      .put<ApiResponse<FormMetadata>>(`${FORM_API}/${formId}`, formMetadata)
      .pipe(
        catchError(this.handleError),
        map((response) => response.data),
        // Clear cache and update forms list
        tap((updatedForm) => {
          this.clearCache();
          const currentForms = this.formsListSubject.value;
          const updatedForms = currentForms.map((form) =>
            form.formId === formId ? updatedForm : form
          );
          this.formsListSubject.next(updatedForms);
        })
      );
  }

  deleteForm(formId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${FORM_API}/${formId}`).pipe(
      catchError(this.handleError),
      map(() => void 0),
      // Clear cache and update forms list
      tap(() => {
        this.clearCache();
        const currentForms = this.formsListSubject.value;
        const filteredForms = currentForms.filter(
          (form) => form.formId !== formId
        );
        this.formsListSubject.next(filteredForms);
      })
    );
  }

  submitFormData(
    formId: string,
    formData: any
  ): Observable<{ submissionId: string }> {
    return this.http
      .post<ApiResponse<{ submissionId: string }>>(
        `${FORM_API}/${formId}/submit`,
        { data: formData }
      )
      .pipe(
        catchError(this.handleError),
        map((response) => response.data)
      );
  }

  getFormSubmissions(
    formId: string,
    page = 1,
    limit = 10,
    filters?: { startDate?: string; endDate?: string }
  ): Observable<PaginatedResponse<any>> {
    const params: any = { page: page.toString(), limit: limit.toString() };
    if (filters?.startDate) params.startDate = filters.startDate;
    if (filters?.endDate) params.endDate = filters.endDate;

    return this.http
      .get<PaginatedResponse<any>>(`${FORM_API}/${formId}/submissions`, {
        params,
      })
      .pipe(retry(2), catchError(this.handleError));
  }

  // Utility methods
  clearCache(): void {
    this.formCache.clear();
  }

  refreshFormsList(): void {
    this.getAllForms(1, 50).subscribe(); // Refresh with larger limit
  }

  private handleError = (error: HttpErrorResponse): Observable<never> => {
    let errorMessage = 'An unknown error occurred';

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = error.error.message;
    } else {
      // Server-side error
      errorMessage =
        error.error?.message || `Error ${error.status}: ${error.message}`;
    }

    console.error('FormMetadataService Error:', error);
    return throwError(() => new Error(errorMessage));
  };
}
