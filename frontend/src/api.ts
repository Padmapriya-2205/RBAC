import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const userId = localStorage.getItem('rbac-user-id');
  if (userId) config.headers.set('x-user-id', userId);
  return config;
});

export type Role = {
  id: number;
  name: string;
  modules?: Module[];
};

export type Module = {
  id: number;
  name: string;
  roles?: Role[];
};

export type User = {
  id: number;
  name: string;
  roles: Role[];
};

export type Permission = {
  roleId: number;
  roleName: string;
  moduleId: number;
  moduleName: string;
};

export type UserPermissions = {
  userId: number;
  userName: string;
  totalModules: number;
  accessibleModules: string[];
};

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    return Array.isArray(message)
      ? message.join(', ')
      : message ?? error.message;
  }
  return error instanceof Error ? error.message : 'Unexpected error';
}
