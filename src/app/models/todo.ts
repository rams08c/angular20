export interface TodoResponse {
  _id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DeleteTodoResponse {
  message: string;
  todo: TodoResponse;
}

export interface Todo {
  id: string;
  title: string;
  completed: boolean;
}

export function mapTodoResponse(response: TodoResponse): Todo {
  return {
    id: response._id,
    title: response.title,
    completed: response.completed,
  };
}
