import type {
  EmailMessage,
  EmailProvider,
} from './email-provider.js';

export class CaptureEmailProvider implements EmailProvider {
  private readonly messages: EmailMessage[] = [];

  async send(message: EmailMessage): Promise<void> {
    this.messages.push({ ...message });
  }

  getMessages(): EmailMessage[] {
    return this.messages.map((message) => ({ ...message }));
  }
}