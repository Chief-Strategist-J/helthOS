export interface ICD10Code {
  id: string;
  code: string;
  description: string;
  category?: string;
  createdAt: string;
}

export interface ICD10SearchParams {
  query: string;
  limit: number;
}
