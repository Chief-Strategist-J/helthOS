export interface QueuePort {
  publish(queue: string, payload: unknown, options?: { delay?: number }): Promise<void>
  subscribe(queue: string, handler: (payload: unknown) => Promise<void>): Promise<void>
}
