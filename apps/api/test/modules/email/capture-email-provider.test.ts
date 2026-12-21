import { describe, expect, it } from 'vitest';

import { CaptureEmailProvider } from '../../../src/modules/email/capture-email-provider.js';

describe('CaptureEmailProvider', () => {
  it('should capture messages in order', async () => {
    const provider = new CaptureEmailProvider();

    const first = {
      to: 'first@example.com',
      subject: 'First message',
      text: 'First body',
    };

    const second = {
      to: 'second@example.com',
      subject: 'Second message',
      text: 'Second body',
    };

    await provider.send(first);
    await provider.send(second);

    expect(provider.getMessages()).toEqual([first, second]);
  });

  it('should keep messages separate between instances', async () => {
    const first = new CaptureEmailProvider();
    const second = new CaptureEmailProvider();

    await first.send({
      to: 'test@example.com',
      subject: 'Test',
      text: 'Test body',
    });

    expect(first.getMessages()).toHaveLength(1);
    expect(second.getMessages()).toEqual([]);
  });

  it('should protect stored messages from external changes', async () => {
    const provider = new CaptureEmailProvider();

    const message = {
      to: 'test@example.com',
      subject: 'Test',
      text: 'Original body',
    };

    await provider.send(message);

    message.text = 'Changed input';

    const messages = provider.getMessages();
    messages[0]!.text = 'Changed output';
    messages.pop();

    expect(provider.getMessages()).toEqual([
      {
        to: 'test@example.com',
        subject: 'Test',
        text: 'Original body',
      },
    ]);
  });
});