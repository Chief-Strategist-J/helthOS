export interface DatabasePort {
  query<T = unknown>(sql: string, params?: unknown[]): Promise<{ rows: T[]; rowCount: number }>
  transaction<T>(fn: (tx: DatabasePort) => Promise<T>): Promise<T>
  close(): Promise<void>
}
