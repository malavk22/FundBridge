import { useState } from 'react';
import { Button } from '../../components/ui/Button';

// The server keeps only hashes of these, so this is the one time they can be read
export function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState<string>();

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied('✓ Copied');
    } catch {
      setCopied('Could not copy. Select the codes and copy them yourself.');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[15px] font-medium text-ink">Two-factor is on. Save your backup codes</p>
        <p className="mt-1 text-[13px]">
          Each code logs you in once if you lose your phone. They are shown only now.
        </p>
      </div>
      <ul
        aria-label="Backup codes"
        className="grid w-fit grid-cols-2 gap-x-8 gap-y-2 rounded-md border border-line bg-canvas px-4 py-3 font-mono text-sm text-ink"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={onDone}>
          I have saved them
        </Button>
        <Button variant="ghost" size="sm" onClick={copy}>
          Copy codes
        </Button>
        <span role="status" className="text-[13px]">
          {copied}
        </span>
      </div>
    </div>
  );
}
