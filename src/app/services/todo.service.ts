import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TodoResponse, DeleteTodoResponse } from '../models/todo';
import { RequestProcessorService } from '../services/request-processor.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class TodoService {
  private apiUrl = `${environment.apiUrl}/todos`;

  constructor(private requestProcessor: RequestProcessorService) {}

  getTodos(): Observable<TodoResponse[]> {
    return this.requestProcessor.get<TodoResponse[]>(this.apiUrl);
  }

  addTodo(todo: Partial<TodoResponse>): Observable<TodoResponse> {
    return this.requestProcessor.post<TodoResponse>(this.apiUrl, todo);
  }

  updateTodo(id: string, completed: boolean): Observable<TodoResponse> {
    return this.requestProcessor.put<TodoResponse>(`${this.apiUrl}/${id}`, {
      completed,
    });
  }

  deleteTodo(id: string): Observable<DeleteTodoResponse> {
    return this.requestProcessor.delete<DeleteTodoResponse>(
      `${this.apiUrl}/${id}`
    );
  }
}
