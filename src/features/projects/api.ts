import { unwrapRequest } from '@/lib/api/client';
import { portfolioApi } from '@/lib/redux/api';
import { store } from '@/lib/redux/store';
import type { ProjectInput } from './types';

export const createAdminProject = (payload: ProjectInput) => unwrapRequest(store.dispatch(portfolioApi.endpoints.createProject.initiate(payload)));
export const updateAdminProject = (id: string, payload: ProjectInput) =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.updateProject.initiate({ id, body: payload })));
export const deleteAdminProject = (id: string) => unwrapRequest(store.dispatch(portfolioApi.endpoints.deleteProject.initiate(id)));
export const setAdminProjectPublished = (id: string, published: boolean) =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.setProjectPublished.initiate({ id, published })));
export const uploadImage = (file: File) => unwrapRequest(store.dispatch(portfolioApi.endpoints.uploadImage.initiate(file)));
