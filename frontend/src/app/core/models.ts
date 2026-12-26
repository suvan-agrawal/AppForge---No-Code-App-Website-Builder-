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
