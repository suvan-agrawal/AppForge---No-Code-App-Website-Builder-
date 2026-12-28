export interface ComponentNode {
  id: string;
  type: string;
  props: Record<string, unknown>;
  children?: ComponentNode[];
}

export interface UserInfo {
  id: number;
  email: string;
  displayName: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserInfo;
}

export interface Project {
  id: number;
  name: string;
  slug: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PageSummary {
  id: number;
  name: string;
  path: string;
  updatedAt: string;
}

export interface PageDetail extends PageSummary {
  projectId: number;
  content: ComponentNode;
}

export type FieldType = 'text' | 'number' | 'boolean' | 'date';

export interface CollectionField {
  name: string;
  type: FieldType;
}

/** A user-defined "table", e.g. tasks(title text, done boolean). Components bind to it by `name`. */
export interface Collection {
  id: number;
  projectId: number;
  name: string;
  fields: CollectionField[];
  recordCount: number;
  updatedAt: string;
}

/** What GET /api/public/sites/{slug} returns: the whole published site in one request. */
export interface PublicSite {
  name: string;
  slug: string;
  pages: { name: string; path: string; content: ComponentNode }[];
  collections: { name: string; fields: CollectionField[] }[];
}

export interface DataRecord {
  id: number;
  data: Record<string, unknown>;
  createdAt: string;
}
