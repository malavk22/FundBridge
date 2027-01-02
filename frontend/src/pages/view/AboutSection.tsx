import type { StartupProfile } from '../../api/startups';
import { formatRupees } from '../../lib/money';
import { Facts, UserLink, ViewCard } from './ViewCard';

const money = (paise?: string | null) => (paise ? formatRupees(BigInt(paise)) : null);

// The basics, product and market of a startup. They share one privacy setting.
export function AboutSection({ profile }: { profile: StartupProfile }) {
  const { basics, product, market } = profile;
  const hasProduct = Object.values(product ?? {}).some(Boolean);
  const hasMarket = Object.values(market ?? {}).some(Boolean);
  return (
    <>
      <ViewCard title="About">
        <div className="flex flex-col gap-5 p-5">
          {basics?.tagline && <p className="text-[19px] text-ink">{basics.tagline}</p>}
          {basics?.description && (
            <p className="whitespace-pre-line break-words text-[15px] leading-[1.6]">
              {basics.description}
            </p>
          )}
          <Facts
            items={[
              ['Legal name', basics?.legalName],
              ['Team size', basics?.teamSize],
              ['Website', basics?.website && <UserLink url={basics.website} />],
              ['Demo video', basics?.demoVideoUrl && <UserLink url={basics.demoVideoUrl} />],
            ]}
          />
        </div>
      </ViewCard>
      {hasProduct && (
        <ViewCard title="Product">
          <div className="p-5">
            <Facts
              items={[
                ['Problem', product?.problem],
                ['Solution', product?.solution],
                ['What makes it different', product?.uniqueValue],
                ['Customers', product?.targetCustomer],
                ['How it makes money', product?.revenueModel],
                ['Pricing', product?.pricing],
                ['How it reaches customers', product?.gtmPlan],
                ['Technology readiness', product?.trl ? `${product.trl} of 9` : null],
              ]}
            />
          </div>
        </ViewCard>
      )}
      {hasMarket && (
        <ViewCard title="Market">
          <div className="p-5">
            <Facts
              items={[
                ['Total market (TAM)', money(market?.tamPaise)],
                ['Market it can serve (SAM)', money(market?.samPaise)],
                ['Market it can win (SOM)', money(market?.somPaise)],
                ['Sources', market?.marketSources],
                ['Competitors', market?.competitors],
              ]}
            />
          </div>
        </ViewCard>
      )}
    </>
  );
}
