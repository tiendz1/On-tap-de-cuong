import type { HomeworkItem, HomeworkTodoState } from '../types';

const HOMEWORKS_CACHE_KEY = 'on_de_cuong_homeworks_cache_v1';
const HOMEWORK_TODO_STATE_KEY = 'on_de_cuong_homework_todo_v1';

export function createEmptyHomeworkTodoState(): HomeworkTodoState {
  return {
    completedTaskKeys: {},
    personalTodos: [],
  };
}

export function loadCachedHomeworks(): HomeworkItem[] {
  try {
    const raw = localStorage.getItem(HOMEWORKS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as HomeworkItem[]) : [];
  } catch {
    return [];
  }
}

export function saveCachedHomeworks(items: HomeworkItem[]): void {
  try {
    localStorage.setItem(HOMEWORKS_CACHE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHomeworkTodoState(): HomeworkTodoState {
  try {
    const raw = localStorage.getItem(HOMEWORK_TODO_STATE_KEY);
    if (!raw) return createEmptyHomeworkTodoState();
    const parsed = JSON.parse(raw) as Partial<HomeworkTodoState>;
    return {
      completedTaskKeys:
        parsed.completedTaskKeys && typeof parsed.completedTaskKeys === 'object'
          ? parsed.completedTaskKeys
          : {},
      personalTodos: Array.isArray(parsed.personalTodos) ? parsed.personalTodos : [],
    };
  } catch {
    return createEmptyHomeworkTodoState();
  }
}

export function saveHomeworkTodoState(state: HomeworkTodoState): void {
  try {
    localStorage.setItem(HOMEWORK_TODO_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
