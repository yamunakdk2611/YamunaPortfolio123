import { unwrapRequest } from '@/lib/api/client';
import { portfolioApi } from '@/lib/redux/api';
import { store } from '@/lib/redux/store';
import type { About, CollectionMap, CollectionName, HeroProfile } from './types';

export const saveAdminCollection = <T>(collection: CollectionName, payload: T[]) =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.saveAdminCollection.initiate({ collection, items: payload as CollectionMap[CollectionName][] }))) as Promise<T[]>;

export const saveAdminAbout = (payload: About) =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.saveAdminAbout.initiate(payload)));

export const uploadAdminCv = (data: string) =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.uploadAdminCv.initiate(data)));

export const uploadAdminCertificate = (data: string) =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.uploadCertificate.initiate(data)));

export const removeAdminCv = () => unwrapRequest(store.dispatch(portfolioApi.endpoints.removeAdminCv.initiate()));

export const getAdminHero = () =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.getAdminHero.initiate()));

export const saveAdminHero = (payload: HeroProfile) =>
  unwrapRequest(store.dispatch(portfolioApi.endpoints.saveAdminHero.initiate(payload)));

export const uploadAdminHeroImage = async (file: File) => {
  return unwrapRequest(store.dispatch(portfolioApi.endpoints.uploadImage.initiate(file)));
};
