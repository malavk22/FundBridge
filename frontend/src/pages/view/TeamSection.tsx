import { useProfileList, type Founder } from '../../api/startups';
import { Avatar } from '../../components/ui/Avatar';
import { initialsOf } from '../../lib/initials';
import { Facts, ListBody, UserLink, ViewCard } from './ViewCard';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// "B.Tech · 6 years of experience · 1 past startup"
function summaryOf(founder: Founder) {
  return [
    founder.education?.[0]?.degree,
    founder.yearsExperience && `${plural(founder.yearsExperience, 'year')} of experience`,
    founder.pastStartupsCount > 0 && plural(founder.pastStartupsCount, 'past startup'),
    founder.pastExitsCount > 0 && plural(founder.pastExitsCount, 'exit'),
  ]
    .filter(Boolean)
    .join(' · ');
}

// full: the Team tab, with education, past roles and equity. Otherwise one short line per founder.
export function TeamSection({ orgId, full = false }: { orgId: string; full?: boolean }) {
  const founders = useProfileList<Founder>(orgId, 'founders');
  return (
    <ViewCard title="Founding team">
      <ListBody query={founders} empty="No founders added yet.">
        {(rows) => (
          <ul className={`grid gap-px bg-line-soft ${full ? '' : 'sm:grid-cols-2'}`}>
            {rows.map((founder) => (
              <li key={founder.id} className="bg-white p-5">
                <div className="flex gap-3.5">
                  <Avatar initials={initialsOf(founder.fullName)} shape="person" size={42} />
                  <div className="min-w-0">
                    <p className="break-words text-[15px] font-semibold text-ink">
                      {founder.fullName} · {founder.roleTitle}
                    </p>
                    <p className="mt-0.5 text-[13px]">{summaryOf(founder)}</p>
                  </div>
                </div>
                {full && (
                  <div className="mt-5">
                    <FounderDetails founder={founder} />
                  </div>
                )}
              </li>
            ))}
            {/* an odd last founder leaves a white cell, not a grey one */}
            {!full && rows.length % 2 === 1 && <li className="hidden bg-white sm:block" />}
          </ul>
        )}
      </ListBody>
    </ViewCard>
  );
}

function FounderDetails({ founder }: { founder: Founder }) {
  const education = founder.education
    ?.map((item) => `${item.degree}, ${item.institution} (${item.year})`)
    .join('\n');
  const roles = founder.pastRoles?.map((item) => `${item.title}, ${item.company}`).join('\n');
  return (
    <Facts
      items={[
        ['Education', education],
        ['Past roles', roles],
        ['Works', founder.isFullTime ? 'Full time' : 'Part time'],
        ['Years in this field', founder.domainYears],
        ['Equity', founder.equityPct === null ? null : `${founder.equityPct}%`],
        ['LinkedIn', founder.linkedinUrl && <UserLink url={founder.linkedinUrl} />],
      ]}
    />
  );
}
