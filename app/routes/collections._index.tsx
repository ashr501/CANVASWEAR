import {type LoaderFunctionArgs} from 'react-router';
import {Link, useLoaderData} from 'react-router';
import {getSeoMeta} from '~/lib/shopify-ui';
import {getBrandConfig} from '~/lib/brand.server';
import {getBrandCollections, type BrandCollection} from '~/lib/brand-collections.server';
import {getAllCollectionProducts} from '~/lib/collection-products.server';
import {CATEGORY_ROOTS, buildFacets, categoryHref, type Facet} from '~/lib/catalog-categories';
import {FEATURES} from '~/lib/features';
import {breadcrumbJsonLd, originOf, titleTemplate} from '~/lib/seo';
import {formatCount} from '~/lib/format';
import Breadcrumbs from '~/components/Breadcrumbs';

/**
 * カテゴリーから探す（/collections）。いまはCANVASWEARSだけで出す（他ブランドは今まで通り404）。
 * パンくずの主役は商品ごとの詳細カテゴリー（メンズ › トップス › ポロシャツ など）に移したので、
 * このページは「性別 → 服の種類」「アイテムの種類」「用途・シーン」の入口をまとめる場所にする。
 */
const ENABLED_BRANDS = new Set(['custom-print']);

/** 用途・シーンとして並べるコレクション（スポーツは用途として見せる） */
const SCENE_HANDLES = new Set(['sports']);

export const meta = ({data}: any) => {
  if (!data) return [{title: 'カテゴリーから探す'}];
  const {brandName, origin, seoUrl} = data;
  return getSeoMeta({
    title: 'カテゴリーから探す',
    titleTemplate: titleTemplate(brandName),
    description: `${brandName}の商品を、レディース・メンズなどの性別、トップスやセットアップなどの服の種類、バッグやシューズ、用途・シーンから探せます。`,
    url: seoUrl,
    jsonLd: [
      breadcrumbJsonLd(origin, [
        {name: 'ホーム', path: '/'},
        {name: 'カテゴリーから探す', path: '/collections'},
      ]),
    ],
  });
};

type Item = BrandCollection | {handle: string; title: string; count: null};

export async function loader({request, context}: LoaderFunctionArgs) {
  const brand = getBrandConfig(context.env, request);
  if (!ENABLED_BRANDS.has(brand.id)) throw new Response('Not found', {status: 404});

  let collections: Item[];
  try {
    collections = await getBrandCollections(context.storefront, brand);
  } catch {
    // 集められなかったときは、ブランド定義で当ブランドのものと分かっているナビのコレクションだけを出す
    collections = brand.nav.map((n) => ({handle: n.handle, title: n.label, count: null}));
  }

  const genderRoots = CATEGORY_ROOTS.filter((r) => r.gender);
  const genders = await Promise.all(
    genderRoots
      .filter((r) => collections.some((c) => c.handle === r.handle))
      .map(async (r) => {
        const products = await getAllCollectionProducts(context.storefront, r.handle).catch(() => null);
        const c = collections.find((x) => x.handle === r.handle)!;
        return {
          handle: r.handle,
          title: c.title,
          count: products ? products.length : c.count,
          facets: products ? buildFacets(products) : ([] as Facet[]),
        };
      }),
  );

  const genderHandles = new Set(genderRoots.map((r) => r.handle));
  const items = collections.filter((c) => !genderHandles.has(c.handle) && !SCENE_HANDLES.has(c.handle));
  const scenes = collections.filter((c) => SCENE_HANDLES.has(c.handle));
  const features = Object.entries(FEATURES)
    .filter(([, f]) => f.brand === brand.id)
    .map(([slug, f]) => ({slug, title: f.title}));

  return {
    genders,
    items,
    scenes,
    features,
    brandName: brand.name,
    origin: originOf(request),
    seoUrl: request.url,
  };
}

export default function CollectionsIndex() {
  const {genders, items, scenes, features} = useLoaderData<typeof loader>();

  return (
    <div>
      <div className="py-10 md:py-14" style={{backgroundColor: 'var(--color-surface)'}}>
        <div className="container-brand">
          <Breadcrumbs items={[{label: 'ホーム', to: '/'}, {label: 'カテゴリーから探す'}]} />
          <h1
            className="text-display-lg mt-6"
            style={{fontFamily: 'var(--font-heading)', color: 'var(--color-text)'}}
          >
            カテゴリーから探す
          </h1>
          <p className="mt-2 text-sm" style={{color: 'var(--color-text-muted)'}}>
            性別と服の種類、アイテムの種類、用途から商品を探せます。
          </p>
        </div>
      </div>

      <div className="section-pad">
        <div className="container-brand space-y-12">
          <section>
            <SectionHeading>性別・服の種類から探す</SectionHeading>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {genders.map((g) => (
                <li
                  key={g.handle}
                  className="p-5"
                  style={{borderRadius: 'var(--radius)', border: '1px solid var(--color-border)'}}
                >
                  <Link
                    to={categoryHref(g.handle)}
                    prefetch="intent"
                    className="flex items-baseline justify-between gap-4 hover:opacity-70"
                    style={{color: 'var(--color-text)'}}
                  >
                    <span className="font-bold text-[17px]">{g.title}</span>
                    <span className="text-xs" style={{color: 'var(--color-text-muted)'}}>
                      {g.count ? `全${formatCount(g.count)}点 ›` : '›'}
                    </span>
                  </Link>
                  {g.handle === 'mens' && (
                    <p className="mt-1 text-xs" style={{color: 'var(--color-text-muted)'}}>
                      男女兼用（ユニセックス）の商品も含みます。
                    </p>
                  )}
                  {g.facets.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                      {g.facets.map((f) => (
                        <li key={f.group.slug}>
                          <Link
                            to={categoryHref(g.handle, f.group.slug)}
                            prefetch="intent"
                            className="underline underline-offset-4 hover:opacity-70"
                            style={{color: 'var(--color-text)'}}
                          >
                            {f.group.label}
                          </Link>
                          <span className="ml-1 text-xs" style={{color: 'var(--color-text-muted)'}}>
                            {f.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <SectionHeading>アイテムの種類から探す</SectionHeading>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <li>
                <CollectionLink to="/products" title="全商品" note="すべての商品を見る" />
              </li>
              {items.map((c) => (
                <li key={c.handle}>
                  <CollectionLink
                    to={`/collections/${c.handle}`}
                    title={c.title}
                    note={c.count ? `全${formatCount(c.count)}点` : undefined}
                  />
                </li>
              ))}
            </ul>
          </section>

          {(scenes.length > 0 || features.length > 0) && (
            <section>
              <SectionHeading>用途・シーンから探す</SectionHeading>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {scenes.map((c) => (
                  <li key={c.handle}>
                    <CollectionLink
                      to={`/collections/${c.handle}`}
                      title={c.title}
                      note={c.count ? `全${formatCount(c.count)}点` : undefined}
                    />
                  </li>
                ))}
                {features.map((f) => (
                  <li key={f.slug}>
                    <CollectionLink to={`/features/${f.slug}`} title={f.title} note="特集" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionHeading({children}: {children: React.ReactNode}) {
  return (
    <h2 className="text-lg font-bold mb-4" style={{color: 'var(--color-text)'}}>
      {children}
    </h2>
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
