import { api } from './api';

export type ContentModuleItem = {
  code: string;
  label: string;
  kind: string;
  count: number;
};

export type KnowledgePageSummary = {
  id: number;
  slug: string;
  title: string;
  visibility: string;
  contentVersion: number;
  publishedAt: string | null;
  contentModule: string;
};

export type KnowledgePageDetail = KnowledgePageSummary & { content: string };

export type CampusSummary = { id: number; slug: string; displayName: string; sortOrder: number };

export type CampusDetail = CampusSummary & { content: string };

export type InstructorBrief = { id: number; name: string; bioPreview: string };

export type InstructorDetail = { id: number; name: string; bio: string };

export async function fetchContentModules(): Promise<ContentModuleItem[]> {
  const res = await api.get<ContentModuleItem[]>('/knowledge/modules');
  return res.data;
}

export async function fetchKnowledgePages(module?: string): Promise<KnowledgePageSummary[]> {
  const res = await api.get<KnowledgePageSummary[]>('/knowledge/pages', {
    params: module ? { module } : {},
  });
  return res.data;
}

export async function fetchKnowledgePage(slug: string): Promise<KnowledgePageDetail> {
  const res = await api.get<KnowledgePageDetail>(`/knowledge/pages/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function fetchCampuses(): Promise<CampusSummary[]> {
  const res = await api.get<CampusSummary[]>('/knowledge/campuses');
  return res.data;
}

export async function fetchCampus(slug: string): Promise<CampusDetail> {
  const res = await api.get<CampusDetail>(`/knowledge/campuses/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function fetchInstructors(): Promise<InstructorBrief[]> {
  const res = await api.get<InstructorBrief[]>('/knowledge/instructors');
  return res.data;
}

export async function fetchInstructor(id: number): Promise<InstructorDetail> {
  const res = await api.get<InstructorDetail>(`/knowledge/instructors/${id}`);
  return res.data;
}
