export interface EmailPort {
  send(to: string, subject: string, html: string, text?: string): Promise<void>
  sendTemplate(to: string, templateId: string, variables: Record<string, unknown>): Promise<void>
}
