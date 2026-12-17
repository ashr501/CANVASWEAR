import {type LoaderFunctionArgs} from 'react-router';
import {Link, useLoaderData} from 'react-router';
import {getSeoMeta} from '~/lib/shopify-ui';
import {getBrandConfig} from '~/lib/brand.server';
import {getBrandCollections, type BrandCollection} from '~/lib/brand-collections.server';
import {breadcrumbJsonLd, originOf, titleTemplate} from '~/lib/seo';
import {formatCount} from '~/lib/format';
import Breadcrumbs from '~/components/Breadcrumbs';

/**
 * コレクション一覧（/collections）。いまはCANVASWEARSだけで出す（他ブランドは今まで通り404）。
 * 一覧の中身は Storefront から毎回集める（app/lib/brand-collections.server.ts）。
 */
const ENABLED_BRANDS = new Set(['custom-print']);

export const meta = ({data}: any) => {
  if (!data) return [{title: 'コレクション一覧'}];
  const {brandName, origin, seoUrl} = data;
  return getSeoMeta({
    title: 'コレクション一覧',
    titleTemplate: titleTemplate(brandName),
    description: `${brandName}のコレクション一覧。レディース、メンズ、キッズ、バッグ、雑貨など、種類ごとに商品を探せます。`,
    url: seoUrl,
    jsonLd: [
      breadcrumbJsonLd(origin, [
        {name: 'ホーム', path: '/'},
        {name: 'コレクション一覧', path: '/collections'},
      ]),
    ],
  });
};

export async function loader({request, context}: LoaderFunctionArgs) {
  const brand = getBrandConfig(context.env, request);
  if (!ENABLED_BRANDS.has(brand.id)) throw new Response('Not found', {status: 404});

  let collections: (BrandCollection | {handle: string; title: string; count: null})[];
  try {
    collections = await getBrandCollections(context.storefront, brand);
  } catch {
    // 集められなかったときは、ブランド定義で当ブランドのものと分かっているナビのコレクションだけを出す
    collections = brand.nav.map((n) => ({handle: n.handle, title: n.label, count: null}));
  }

  return {
    collections,
    brandName: brand.name,
    origin: originOf(request),
    seoUrl: request.url,
  };
}

export default function CollectionsIndex() {
  const {collections} = useLoaderData<typeof loader>();

  return (
    <div>
      <div className="py-10 md:py-14" style={{backgroundColor: 'var(--color-surface)'}}>
        <div className="container-brand">
          <Breadcrumbs items={[{label: 'ホーム', to: '/'}, {label: 'コレクション一覧'}]} />
          <h1
            className="text-display-lg mt-6"
            style={{fontFamily: 'var(--font-heading)', color: 'var(--color-text)'}}
          >
            コレクション一覧
          </h1>
          <p className="mt-2 text-sm" style={{color: 'var(--color-text-muted)'}}>
            {collections.length}件のコレクション
          </p>
        </div>
      </div>

      <div className="section-pad">
        <div className="container-brand">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <li>
              <CollectionLink to="/products" title="全商品" note="すべての商品を見る" />
            </li>
            {collections.map((c) => (
              <li key={c.handle}>
                <CollectionLink
                  to={`/collections/${c.handle}`}
                  title={c.title}
                  note={c.count ? `全${formatCount(c.count)}点` : undefined}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function CollectionLink({to, title, note}: {to: string; title: string; note?: string}) {
  return (
    <Link
      to={to}
      prefetch="intent"
      className="flex items-center justify-between gap-4 px-5 py-4 h-full transition-opacity hover:opacity-70"
      style={{
        borderRadius: 'var(--radius)',
        border: '1px solid var(--color-border)',
        color: 'var(--color-text)',
      }}
    >
      <span className="font-bold text-[15px]">{title}</span>
      <span className="text-xs shrink-0" style={{color: 'var(--color-text-muted)'}}>
        {note ? `${note} ›` : '›'}
      </span>
    </Link>
  );
}
