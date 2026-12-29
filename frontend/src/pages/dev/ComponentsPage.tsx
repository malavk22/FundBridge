import { useState, type ReactNode } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Chip } from '../../components/ui/Chip';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { Toggle } from '../../components/ui/Toggle';

// Development only: shows every component next to screen 20 of docs/design so we can compare them.
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-[22px]">
      <h2 className="mb-4 font-mono text-label uppercase text-green-ink">{title}</h2>
      {children}
    </section>
  );
}

function ButtonsSection() {
  return (
    <Section title="Buttons">
      <div className="flex flex-wrap items-center gap-2.5">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Delete</Button>
        <Button disabled>Disabled</Button>
        <Button size="sm">Small</Button>
      </div>
      <p className="mt-3.5 text-[13px]">
        Black is the action colour. One primary button per area. Focus: 2px ink outline, 2px offset.
      </p>
    </Section>
  );
}

function BadgesSection() {
  return (
    <Section title="Badges">
      <div className="flex flex-wrap gap-2">
        <Badge variant="verified">✓ Verified</Badge>
        <Badge variant="verified">✓ L3 DPIIT</Badge>
        <Badge variant="review">In review</Badge>
        <Badge variant="private">Private</Badge>
        <Badge>Not started</Badge>
        <Badge variant="danger">User.ban</Badge>
        <Badge variant="dark">Exited · 3.1×</Badge>
      </div>
    </Section>
  );
}

function InputsSection() {
  const [stage, setStage] = useState('Seed');
  const [agreed, setAgreed] = useState(true);
  const [on, setOn] = useState(true);

  return (
    <Section title="Inputs">
      <div className="grid grid-cols-3 gap-3.5">
        <Field label="Default" htmlFor="dev-default">
          <Input id="dev-default" defaultValue="Krishi Grid Labs" />
        </Field>
        <Field label="Focus (click into it)" htmlFor="dev-focus">
          <Input id="dev-focus" defaultValue="aarav@krish" />
        </Field>
        <Field label="Error" htmlFor="dev-error" error="Enter a valid CIN (21 characters)">
          <Input
            id="dev-error"
            defaultValue="abc"
            aria-invalid="true"
            aria-describedby="dev-error-error"
          />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-5">
        <div className="flex gap-1.5">
          {['Seed', 'Pre-seed', 'Series A'].map((name) => (
            <Chip key={name} selected={stage === name} onClick={() => setStage(name)}>
              {name}
            </Chip>
          ))}
        </div>
        <Checkbox checked={agreed} onChange={(event) => setAgreed(event.target.checked)}>
          Checkbox
        </Checkbox>
        <Toggle checked={on} onChange={setOn} label="Switch" />
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Switch {on ? 'on' : 'off'}
        </span>
      </div>
    </Section>
  );
}

export default function ComponentsPage() {
  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-site px-8 py-10">
        <p className="font-mono text-label uppercase text-muted">Design system · locked</p>
        <h1 className="mb-8 mt-3 text-title text-ink">Components and states</h1>
        <div className="grid gap-4 md:grid-cols-2">
          <ButtonsSection />
          <BadgesSection />
          <InputsSection />
        </div>
      </div>
    </main>
  );
}
