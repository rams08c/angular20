import { inject, Injectable } from '@angular/core';
import { Todo } from '../../models/todo';
import TodoData from '../../db/Todo.json';
import { RequestProcessor } from '../../utlis/request-processor';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Todoservice {
  private requestProcessor = inject(RequestProcessor);
  getTodos(): Observable<any> {
    return this.requestProcessor.processRequest<any>('TODO_API', 'get');
  }

  addTodo(todo: Partial<Todo>): Observable<any> {
    return this.requestProcessor.processRequest<any>(
      'TODO_API',
      'post',
      undefined,
      todo
    );
  }

  deleteTodo(id: string): Observable<any> {
    return this.requestProcessor.processRequest<any>('TODO_API', 'delete', id);
  }
  updateTodo(id: string, completed: boolean): Observable<any> {
    console.log('id', id);
    return this.requestProcessor.processRequest<any>('TODO_API', 'put', id, {
      completed,
    });
  }
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
