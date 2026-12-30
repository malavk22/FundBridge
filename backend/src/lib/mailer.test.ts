import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env.js';

// The setup file replaces lib/mailer with a mailbox, so load the real one here
const { sendMail, formatMailForTerminal } =
  await vi.importActual<typeof import('./mailer.js')>('./mailer.js');

const mail = { to: 'ana@example.com', subject: 'Your code', text: 'Your code is 123456.' };

describe('mailer without SMTP_HOST', () => {
  const originalHost = env.SMTP_HOST;
  afterEach(() => {
    env.SMTP_HOST = originalHost;
    vi.restoreAllMocks();
  });

  it('prints the recipient, subject and code in the terminal', () => {
    const text = formatMailForTerminal(mail);
    expect(text).toContain('ana@example.com');
    expect(text).toContain('Your code');
    expect(text).toContain('123456');
  });

  it('prints instead of sending when SMTP_HOST is empty', async () => {
    env.SMTP_HOST = '';
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await sendMail(mail);
    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0][0])).toContain('123456');
  });
});
