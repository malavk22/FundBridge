import { useState } from 'react';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Chip } from '../../components/ui/Chip';
import { Field } from '../../components/ui/Field';
import { Input } from '../../components/ui/Input';
import { KpiTile } from '../../components/ui/KpiTile';
import { ScoreBar } from '../../components/ui/ScoreBar';
import { ScoreBreakdown } from '../../components/ui/ScoreBreakdown';
import { ScoreNumber } from '../../components/ui/ScoreNumber';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Tabs } from '../../components/ui/Tabs';
import { Toggle } from '../../components/ui/Toggle';
import { BestFitSection, KanbanSection, RoundSection, TableSection } from './CardsSections';
import { Section } from './Section';
import { ShellSections } from './ShellSections';
import { StatesSection } from './StatesSections';

// Development only: shows every component next to screen 20 of docs/design so we can compare them.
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

const matchRows = [
  { label: 'Sector', score: 30, max: 30 },
  { label: 'Stage', score: 20, max: 20 },
  { label: 'Ticket', score: 22, max: 25 },
];

function NumbersSection() {
  return (
    <Section title="Numbers and scores">
      <div className="grid grid-cols-[1.2fr_1fr_1fr] items-start gap-3.5">
        <KpiTile
          label="New matches"
          value="14"
          note="+5 since Monday"
          bars={[12, 16, 14, 20, 22, 28, 34]}
        />
        <ScoreNumber value={92} caption="Match / 100" />
        <div>
          <ScoreBreakdown rows={matchRows} />
          <div className="mt-2">
            <ScoreBar value={72} tone="green" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
              List bar = green
            </span>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3.5">
        <KpiTile label="Requests pending" value="4" note="Oldest 2 days ago" tone="warn" />
        <KpiTile label="Shortlisted" value="9" note="In 2 lists" tone="neutral" />
      </div>
    </Section>
  );
}

function TabsSection() {
  const [tab, setTab] = useState('overview');
  const [box, setBox] = useState('incoming');
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'team', label: 'Team' },
    { id: 'traction', label: 'Traction' },
  ];
  const boxes = [
    { id: 'incoming', label: 'Incoming' },
    { id: 'outgoing', label: 'Outgoing' },
  ];

  return (
    <Section title="Tabs and segments">
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <div className="mt-4">
        <SegmentedControl items={boxes} value={box} onChange={setBox} />
      </div>
    </Section>
  );
}

function AvatarsSection() {
  return (
    <Section title="Avatars">
      <div className="flex items-center gap-4">
        <Avatar initials="WS" />
        <Avatar initials="RS" shape="person" size={32} />
        <Avatar initials="KG" size={70} />
      </div>
      <p className="mt-3.5 text-[13px]">Companies: outlined square. People: solid black circle.</p>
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
          <NumbersSection />
          <TabsSection />
          <AvatarsSection />
          <TableSection />
          <BestFitSection />
          <RoundSection />
          <StatesSection />
          <KanbanSection />
          <ShellSections />
        </div>
      </div>
    </main>
  );
}
