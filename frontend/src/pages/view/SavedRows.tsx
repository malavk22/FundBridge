import { useProfileList } from '../../api/startups';
import type { Item, ListConfig } from '../profile/itemLists';
import { ListBody, UserLink, ViewCard } from './ViewCard';

// A list from the edit page (awards, yearly figures, risks ...), read only. It uses the same two lines per row.
export function SavedRows({ orgId, config }: { orgId: string; config: ListConfig }) {
  const items = useProfileList<Item>(orgId, config.path, config.owner);
  return (
    <ViewCard title={config.title}>
      <ListBody query={items} empty="Nothing added yet.">
        {(rows) => (
          <ul className="px-5">
            {rows.map((item) => {
              const { title, detail } = config.summary(item);
              return (
                <li key={item.id} className="border-b border-line-soft py-3.5 last:border-b-0">
                  <p className="break-words text-[15px] font-semibold text-ink">{title}</p>
                  {detail && (
                    <p className="whitespace-pre-line break-words text-[13px]">{detail}</p>
                  )}
                  {typeof item.url === 'string' && (
                    <p className="text-[13px]">
                      <UserLink url={item.url} />
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </ListBody>
    </ViewCard>
  );
}
