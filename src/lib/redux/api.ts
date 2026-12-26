import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type { About, CollectionMap, CollectionName, HeroProfile, PortfolioContent } from '@/features/portfolio/types';
import type { Project, ProjectInput } from '@/features/projects/types';
import type { ContactMessage } from '@/features/contact/types';
import type { ContactInput } from '@/features/contact/schemas';
import { IMAGE_CHUNK_BYTES } from '@/lib/image-upload';

const collectionTags = {
  stack: 'Stack',
  experience: 'Experience',
  education: 'Education',
  achievements: 'Achievements',
} as const;

type CollectionItems = CollectionMap[CollectionName][];
type ContactResult = { ok: true; message: string; notificationSent: boolean; notificationStatus: 'sent' | 'failed' | 'not_configured'; duplicate?: boolean };
type PortfolioResponse = PortfolioContent & { projects: Project[] };

type ApiEnvelope = { success: boolean; message?: string; data?: unknown };
const isApiEnvelope = (value: unknown): value is ApiEnvelope =>
  typeof value === 'object' && value !== null && 'success' in value;

const rawBaseQuery = fetchBaseQuery({ baseUrl: '/api', credentials: 'include' });
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if ('error' in result) return result;

  if (isApiEnvelope(result.data)) {
    if (result.data.success) return { ...result, data: result.data.data };
    return {
      error: {
        status: result.meta?.response?.status ?? 'CUSTOM_ERROR',
        error: result.data.message || 'The request could not be completed.',
        data: result.data,
      },
      meta: result.meta,
    };
  }
  return result;
};

export const portfolioApi = createApi({
  reducerPath: 'portfolioApi',
  baseQuery,
  tagTypes: ['Portfolio', 'Profile', 'About', 'Projects', 'Stack', 'Experience', 'Education', 'Achievements', 'Messages', 'CV'],
  keepUnusedDataFor: 60,
  endpoints: (build) => ({
    getPortfolio: build.query<PortfolioResponse, void>({
      query: () => '/portfolio',
      providesTags: ['Portfolio', 'Profile', 'About', 'Projects', 'Stack', 'Experience', 'Education', 'Achievements', 'CV'],
    }),
    getAdminHero: build.query<HeroProfile, void>({ query: () => '/admin/hero', providesTags: ['Profile'] }),
    saveAdminHero: build.mutation<HeroProfile, HeroProfile>({
      query: (body) => ({ url: '/admin/hero', method: 'PUT', body }),
      invalidatesTags: ['Profile', 'Portfolio'],
    }),
    uploadImage: build.mutation<{ url: string }, File>({
      // Sends the file as binary parts; the URL exists only after the server has verified them all.
      queryFn: async (file, _api, _extraOptions, request) => {
        const started = await request({
          url: '/admin/uploads',
          method: 'POST',
          body: { filename: file.name, type: file.type, size: file.size },
        });
        if (started.error) return { error: started.error };
        const url = `/admin/uploads/${(started.data as { id: string }).id}`;
        for (let part = 0; part * IMAGE_CHUNK_BYTES < file.size; part += 1) {
          const sent = await request({
            url: `${url}?part=${part}`,
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: file.slice(part * IMAGE_CHUNK_BYTES, (part + 1) * IMAGE_CHUNK_BYTES),
          });
          if (sent.error) return { error: sent.error };
        }
        const completed = await request({ url, method: 'POST' });
        if (completed.error) return { error: completed.error };
        return { data: completed.data as { url: string } };
      },
    }),
    uploadCertificate: build.mutation<{ url: string }, string>({
      query: (data) => ({ url: '/admin/uploads/certificate', method: 'POST', body: { data } }),
    }),
    getAdminAbout: build.query<About, void>({ query: () => '/admin/about', providesTags: ['About'] }),
    saveAdminAbout: build.mutation<About, About>({
      query: (body) => ({ url: '/admin/about', method: 'PUT', body }),
      invalidatesTags: ['About', 'Portfolio'],
    }),
    getAdminCollection: build.query<CollectionItems, CollectionName>({
      query: (collection) => `/admin/${collection}`,
      providesTags: (_result, _error, collection) => [{ type: collectionTags[collection], id: 'LIST' }],
    }),
    saveAdminCollection: build.mutation<CollectionItems, { collection: CollectionName; items: CollectionItems }>({
      query: ({ collection, items }) => ({ url: `/admin/${collection}`, method: 'PUT', body: items }),
      invalidatesTags: (_result, _error, { collection }) => [
        { type: collectionTags[collection], id: 'LIST' },
        'Portfolio',
      ],
    }),
    getAdminProjects: build.query<Project[], void>({ query: () => '/admin/projects', providesTags: ['Projects'] }),
    getPublicProjects: build.query<Project[], void>({ query: () => '/projects', providesTags: ['Projects'] }),
    getProject: build.query<Project | null, string>({ query: (slug) => `/projects/${encodeURIComponent(slug)}` }),
    createProject: build.mutation<Project, ProjectInput>({
      query: (body) => ({ url: '/admin/projects', method: 'POST', body }),
      invalidatesTags: ['Projects', 'Portfolio'],
    }),
    updateProject: build.mutation<Project, { id: string; body: ProjectInput }>({
      query: ({ id, body }) => ({ url: `/admin/projects/${encodeURIComponent(id)}`, method: 'PUT', body }),
      invalidatesTags: ['Projects', 'Portfolio'],
    }),
    deleteProject: build.mutation<{ ok: true }, string>({
      query: (id) => ({ url: `/admin/projects/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: ['Projects', 'Portfolio'],
    }),
    setProjectPublished: build.mutation<{ ok: true }, { id: string; published: boolean }>({
      query: ({ id, published }) => ({ url: `/admin/projects/${encodeURIComponent(id)}/publish`, method: 'PATCH', body: { published } }),
      invalidatesTags: ['Projects', 'Portfolio'],
    }),
    getAdminMessages: build.query<ContactMessage[], void>({ query: () => '/admin/messages', providesTags: ['Messages'] }),
    setMessageRead: build.mutation<{ ok: true }, { id: string; isRead: boolean }>({
      query: ({ id, isRead }) => ({ url: `/admin/messages/${encodeURIComponent(id)}`, method: 'PUT', body: { is_read: isRead } }),
      invalidatesTags: ['Messages'],
    }),
    deleteMessage: build.mutation<{ ok: true }, string>({
      query: (id) => ({ url: `/admin/messages/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: ['Messages'],
    }),
    submitContact: build.mutation<ContactResult, ContactInput>({
      query: (body) => ({ url: '/contact', method: 'POST', body }),
    }),
    getAdminCv: build.query<string, void>({
      query: () => '/admin/cv',
      transformResponse: (response: { url: string }) => response.url,
      providesTags: ['CV'],
    }),
    uploadAdminCv: build.mutation<{ ok: true; url: string }, string>({
      query: (data) => ({ url: '/admin/cv', method: 'POST', body: { data } }),
      invalidatesTags: ['CV', 'Portfolio'],
    }),
    removeAdminCv: build.mutation<{ ok: true }, void>({
      query: () => ({ url: '/admin/cv', method: 'DELETE' }),
      invalidatesTags: ['CV', 'Portfolio'],
    }),
    loginAdmin: build.mutation<{ ok: true }, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    logoutAdmin: build.mutation<{ ok: true }, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
    }),
  }),
});

