import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import * as AppConstant from '../app.constant';
import { Observable } from 'rxjs';
@Injectable({
  providedIn: 'root',
})
export class RequestProcessor {
  private http = inject(HttpClient);
  constructor() {}
  processRequest<T>(
    url: string,
    method: string,
    id?: any,
    params?: any
  ): Observable<T> {
    url = (AppConstant as Record<string, string>)[url] || url; // Use AppConstant if available
    if (id) {
      url = `${url}/${id}`;
    }
    switch (method.toLowerCase()) {
      case 'get':
        return this.http.get<T>(url, { params });
      case 'post':
        return this.http.post<T>(url, params);
      case 'put':
        return this.http.put<T>(url, params);
      case 'patch':
        return this.http.patch<T>(url, params);
      case 'delete':
        return this.http.delete<T>(url, { params });
      default:
        throw new Error('Unsupported HTTP method');
    }
  }
}
