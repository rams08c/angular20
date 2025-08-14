import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { MatListModule } from '@angular/material/list';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { TodoStore } from '../../store/todo-store';
import {
  MatButtonToggleModule,
  MatButtonToggleGroup,
} from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-todos',
  imports: [
    CommonModule,
    MatSelectModule,
    MatListModule,
    MatCardModule,
    MatInputModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './todos.html',
  styleUrl: './todos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Todos {
  readonly toDoStore = inject(TodoStore);
  filterGroup = viewChild.required(MatButtonToggleGroup);
  constructor() {
    effect(() => {
      const filterGroup = this.filterGroup();
      if (filterGroup) {
        filterGroup.value = this.toDoStore.filter();
      }
    });
  }
  ngOnInit() {
    this.loadTodos();
  }

  async loadTodos() {
    await this.toDoStore.loadTodos();
  }

  async onAddTodo(title: string) {
    if (title) {
      try {
        await this.toDoStore.addTodo(title);
        console.log('Todo added:', title);
      } catch (error) {
        console.error('Error adding todo:', error);
      }
    }
  }
  async onDeleteTodo(id: string, event: MouseEvent) {
    try {
      event.stopPropagation(); // Prevent the click from propagating to the list option
      await this.toDoStore.deleteTodo(id);
      console.log('Todo deleted:', id);
    } catch (error) {
      console.error('Error deleting todo:', error);
    }
  }
  onTodoUpdate(id: string, completed: boolean) {
    if (!id || completed === undefined) {
      console.error('Invalid todo update parameters:', { id, completed });
      return;
    }

    // Find the current todo
    const currentTodo = this.toDoStore.todos().find((todo) => todo.id === id);
    if (!currentTodo) {
      console.error('Todo not found:', id);
      return;
    }

    // Only update if the state has actually changed
    if (currentTodo.completed !== completed) {
      this.toDoStore
        .updateTodo(id, completed)
        .then(() => {
          console.log('Todo updated:', id, 'Completed:', completed);
        })
        .catch((error) => {
          console.error('Error updating todo:', error);
        });
    } else {
      console.log('Todo state unchanged, skipping update');
    }
  }
  onFilterChange(filter: 'all' | 'pending' | 'completed') {
    console.log('Filter changed:', filter);
    this.toDoStore.updateFilter(filter);
  }
}
