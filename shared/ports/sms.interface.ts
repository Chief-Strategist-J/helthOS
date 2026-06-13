export interface SmsPort {
  send(to: string, message: string): Promise<void>
}
