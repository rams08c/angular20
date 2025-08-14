import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { TodoService } from '../services/todo.service';
import { Todo, TodoResponse } from '../models/todo';

export type TodoFilter = 'all' | 'pending' | 'completed';

interface TodoState {
  todos: Todo[];
  isLoading: boolean;
  filter: TodoFilter;
  error: string | null;
}

const initialState: TodoState = {
  todos: [],
  isLoading: false,
  filter: 'all',
  error: null,
};

const mapTodoResponse = (todo: TodoResponse): Todo => ({
  id: todo._id,
  title: todo.title,
  completed: todo.completed,
});

export const TodoStore = signalStore(
  { providedIn: 'root' },
  withState<TodoState>(initialState),
  withMethods((store, todoService = inject(TodoService)) => ({
    async loadTodos() {
      try {
        patchState(store, { isLoading: true, error: null });
        const todos = await firstValueFrom(todoService.getTodos());
        patchState(store, {
          todos: todos.map(mapTodoResponse),
          isLoading: false,
        });
      } catch (error) {
        patchState(store, {
          error:
            error instanceof Error ? error.message : 'Failed to load todos',
          isLoading: false,
        });
      }
    },

    async addTodo(title: string) {
      if (!title) {
        patchState(store, { error: 'Title is required' });
        return;
      }

      try {
        patchState(store, { isLoading: true, error: null });
        const response = await firstValueFrom(
          todoService.addTodo({ title, completed: false })
        );
        const newTodo = mapTodoResponse(response);

        patchState(store, (state) => ({
          todos: [...state.todos, newTodo],
          isLoading: false,
        }));
      } catch (error) {
        patchState(store, {
          error: error instanceof Error ? error.message : 'Failed to add todo',
          isLoading: false,
        });
      }
    },

    async deleteTodo(id: string) {
      try {
        patchState(store, { isLoading: true, error: null });
        const response = await firstValueFrom(todoService.deleteTodo(id));

        patchState(store, (state) => ({
          todos: state.todos.filter((todo) => todo.id !== response.todo._id),
          isLoading: false,
        }));
      } catch (error) {
        patchState(store, {
          error:
            error instanceof Error ? error.message : 'Failed to delete todo',
          isLoading: false,
        });
      }
    },

    async updateTodo(id: string, completed: boolean) {
      try {
        patchState(store, { isLoading: true, error: null });
        const response = await firstValueFrom(
          todoService.updateTodo(id, completed)
        );

        patchState(store, (state) => ({
          todos: state.todos.map((todo) =>
            todo.id === response._id ? mapTodoResponse(response) : todo
          ),
          isLoading: false,
        }));
      } catch (error) {
        patchState(store, {
          error:
            error instanceof Error ? error.message : 'Failed to update todo',
          isLoading: false,
        });
      }
    },

    updateFilter(filter: TodoFilter) {
      patchState(store, { filter });
    },
  })),
  withComputed((store) => ({
    filteredTodos: computed(() => {
      const todos = store.todos();
      const filter = store.filter();

      switch (filter) {
        case 'pending':
          return todos.filter((todo) => !todo.completed);
        case 'completed':
          return todos.filter((todo) => todo.completed);
        default:
          return todos;
      }
    }),
    hasError: computed(() => store.error() !== null),
  }))
);
