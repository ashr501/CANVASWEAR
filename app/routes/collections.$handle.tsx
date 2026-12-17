import {type LoaderFunctionArgs} from 'react-router';
import {Await, Link, useLoaderData, useLocation, useOutletContext} from 'react-router';
import {Suspense} from 'react';
import {Pagination, getPaginationVariables, getSeoMeta} from '~/lib/shopify-ui';
import {COLLECTION_QUERY} from '~/lib/queries';
import ProductCard from '~/components/ProductCard';
import CategoryFilterChips from '~/components/CategoryFilterChips';
import SortSelect from '~/components/SortSelect';
import {getBrandConfig} from '~/lib/brand.server';
import {getSortVariables} from '~/lib/sort';
import {breadcrumbJsonLd, originOf, stripHtml, titleTemplate} from '~/lib/seo';
import clsx from 'clsx';
import {countCollection} from '~/lib/counts.server';
import {formatCount} from '~/lib/format';
import {isBoldBrand, type PublicBrand} from '~/lib/brands';
import Breadcrumbs from '~/components/Breadcrumbs';
import {getAllCollectionProducts} from '~/lib/collection-products.server';
import {
  buildFacets,
  categoryHref,
  collectionCrumbs,
  findRoot,
  matchesKindParam,
  resolveKindParam,
  type Crumb,
  type Facet,
} from '~/lib/catalog-categories';

/** 詳細カテゴリーで絞り込んだときの1ページの件数 */
const KIND_PAGE_SIZE = 48;

export const meta = ({data}: any) => {
  if (!data?.collection) return [{title: 'コレクション'}];
  const {collection, seoUrl, brandName, origin, handle, brandId, crumbs, pageTitle} = data;
  const canonical = seoUrl.split('?')[0];

  return getSeoMeta({
    title: pageTitle ?? collection.title,
    titleTemplate: titleTemplate(brandName),
    description: collection.description
      ? stripHtml(collection.description)
      : undefined,
    url: seoUrl,
    media: collection.image?.url ?? undefined,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: collection.title,
        description: collection.description || undefined,
        url: canonical,
      },
      breadcrumbJsonLd(
        origin,
        brandId === 'custom-print' && crumbs
          ? [
              {name: 'ホーム', path: '/'},
              ...(crumbs as Crumb[]).map((c, i, all) => ({
                name: c.label,
                // 最後（このページ）はリンクを持たないので、今のURLを入れる
                path: i === all.length - 1 ? new URL(seoUrl).pathname + new URL(seoUrl).search : c.to!,
              })),
            ]
          : [
              {name: 'ホーム', path: '/'},
              {name: '全商品', path: '/products'},
              {name: collection.title, path: `/collections/${handle}`},
            ],
      ),
      // 一覧の中身をGoogleに伝える。リッチリザルトの対象になりうる
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: (data.filtered?.nodes ?? collection.products?.nodes ?? [])
          .slice(0, 24)
          .map((p: any, i: number) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `${origin}/products/${p.handle}`,
            name: p.title,
          })),
      },
    ],
  });
};

export async function loader({params, request, context}: LoaderFunctionArgs) {
  const {handle} = params;
  if (!handle) throw new Response('Not found', {status: 404});

  const brand = getBrandConfig(context.env, request);
  const paginationVariables = getPaginationVariables(request, {pageBy: 48});
  const sortVariables = getSortVariables(new URL(request.url).searchParams.get('sort'));

  const collection = await context.storefront.query(COLLECTION_QUERY, {
    variables: {
      handle,
      ...paginationVariables,
      ...sortVariables,
      country: context.storefront.i18n.country,
      language: context.storefront.i18n.language,
    },
    // コレクション公開状態の変更が長時間キャッシュされて反映されない
    // ことがあったため、明示的に短いキャッシュにしておく
    cache: context.storefront.CacheShort(),
  });

  if (!collection.collection) throw new Response('Not found', {status: 404});

  // CANVASWEARS：メンズ・レディースなどの入口では、詳細カテゴリー（トップス › ポロシャツ など）で探せるようにする。
  // カテゴリーは app/lib/catalog-categories.ts で、販売中の商品名と既存タグから決める。
  const url = new URL(request.url);
  const root = brand.id === 'custom-print' ? findRoot(handle) : undefined;
  let facets: Facet[] | null = null;
  let filtered: {nodes: any[]; total: number; page: number; totalPages: number} | null = null;
  let kindParam = root ? resolveKindParam(url.searchParams.get('kind')) : null;
  if (root) {
    const all = await getAllCollectionProducts(context.storefront, handle, sortVariables).catch(
      () => null,
    );
    if (all) {
      facets = buildFacets(all);
      if (kindParam) {
        const param = kindParam;
        const matched = all.filter((p) => matchesKindParam(param, p.title, p.tags ?? []));
        const totalPages = Math.max(1, Math.ceil(matched.length / KIND_PAGE_SIZE));
        const page = Math.min(
          totalPages,
          Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1),
        );
        filtered = {
          nodes: matched.slice((page - 1) * KIND_PAGE_SIZE, page * KIND_PAGE_SIZE),
          total: matched.length,
          page,
          totalPages,
        };
      }
    } else {
      // 全件を集められなかったときは絞り込みを出さず、いつもの一覧にする
      kindParam = null;
    }
  }
  const title = collection.collection.title;
  const crumbs: Crumb[] | null =
    brand.id === 'custom-print'
      ? root
        ? collectionCrumbs(handle, title, kindParam)
        : [{label: title}]
      : null;
  const kindLabel = kindParam ? (kindParam.type === 'kind' ? kindParam.kind.label : kindParam.group.label) : null;

  return ({
    // 総件数は数えるのに時間がかかるので、一覧を先に返して後から流し込む
    count: countCollection(context.storefront, handle).catch(() => null),
    collection: collection.collection,
    brandId: brand.id,
    brandName: brand.name,
    origin: originOf(request),
    seoUrl: request.url,
    handle,
    crumbs,
    facets,
    filtered,
    activeKind: kindParam
      ? {
          slug: kindParam.type === 'kind' ? kindParam.kind.slug : kindParam.group.slug,
          group: kindParam.group.slug,
        }
      : null,
    pageTitle: kindLabel ? `${title}の${kindLabel}` : null,
  });
}

export default function CollectionPage() {
  const {collection, brandId, handle, count, crumbs, facets, filtered, activeKind, pageTitle} =
    useLoaderData<typeof loader>();
  const {brand} = useOutletContext<{brand: PublicBrand}>();
  const isAvantGarde = isBoldBrand(brandId);

  return (
    <div>
      {/* コレクションヘッダー */}
      <div
        className={brand.uiMode === 'clean' ? 'py-10 md:py-14' : 'py-16 md:py-24'}
        style={
          isAvantGarde
            ? {borderBottom: '1px solid var(--color-border)'}
            : {backgroundColor: 'var(--color-surface)'}
        }
      >
        <div className="container-brand">
          {crumbs && (
            <div className="mb-6">
              <Breadcrumbs items={[{label: 'ホーム', to: '/'}, ...crumbs]} />
            </div>
          )}
          <p
            className="text-xs tracking-widest uppercase mb-3"
            style={{color: isAvantGarde ? 'var(--color-accent)' : 'var(--color-primary)'}}
          >
            COLLECTION
          </p>
          <h1
            className={clsx(
              'text-display-lg',
              isAvantGarde ? 'tracking-[0.08em] uppercase' : 'italic',
            )}
            style={{fontFamily: 'var(--font-heading)', color: 'var(--color-text)'}}
          >
            {pageTitle ?? collection.title}
          </h1>
          {filtered ? (
            <p className="mt-2 text-sm" style={{color: 'var(--color-text-muted)'}}>
              全{formatCount(filtered.total)}点
            </p>
          ) : (
          <Suspense fallback={null}>
            <Await resolve={count} errorElement={null}>
              {(n: number | null) =>
                n ? (
                  <p className="mt-2 text-sm" style={{color: 'var(--color-text-muted)'}}>
                    全{formatCount(n)}点
                  </p>
                ) : null
              }
            </Await>
          </Suspense>
          )}
          {brandId === 'custom-print' && handle === 'mens' && (
            <p className="mt-2 text-xs" style={{color: 'var(--color-text-muted)'}}>
              男女兼用（ユニセックス）の商品も含みます。
            </p>
          )}
          {!filtered && collection.description && (
            <p
              className="mt-4 text-sm leading-loose max-w-xl"
              style={{color: 'var(--color-text-muted)'}}
            >
              {collection.description}
            </p>
          )}
        </div>
      </div>

      {/* 商品グリッド */}
      <div className="section-pad">
        <div className="container-brand">
          {/* カテゴリ絞り込み・並び替え */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
            <CategoryFilterChips nav={brand.nav} activeHandle={handle} />
            <SortSelect />
          </div>

          {facets && facets.length > 0 && (
            <KindChips handle={handle} facets={facets} active={activeKind} />
          )}

          {filtered ? (
            <FilteredGrid filtered={filtered} brandId={brandId} />
          ) : collection.products.nodes.length === 0 ? (
            <div className="text-center py-24">
              <p
                className="text-sm tracking-widest"
                style={{color: 'var(--color-text-muted)'}}
              >
                {isAvantGarde ? 'NO PRODUCTS FOUND' : '商品がありません'}
              </p>
            </div>
          ) : (
            <Pagination connection={collection.products}>
              {({nodes, isLoading, PreviousLink, NextLink}) => (
                <>
                  <div className="text-center mb-8">
                    <PreviousLink className="btn-outline">
                      {isLoading
                        ? isAvantGarde
                          ? 'LOADING...'
                          : '読み込み中...'
                        : isAvantGarde
                        ? 'LOAD PREVIOUS'
                        : '前を表示'}
                    </PreviousLink>
                  </div>
                  <div className="product-grid">
                    {nodes.map((product: any) => (
                      <ProductCard key={product.id} product={product} brandId={brandId} />
                    ))}
                  </div>
                  <div className="text-center mt-12">
                    <NextLink className="btn-outline">
                      {isLoading
                        ? isAvantGarde
                          ? 'LOADING...'
                          : '読み込み中...'
                        : isAvantGarde
                        ? 'LOAD MORE'
                        : 'もっと見る'}
                    </NextLink>
                  </div>
                </>
              )}
            </Pagination>
          )}
        </div>
      </div>
    </div>
  );
}

/** 詳細カテゴリーの切り替え。実際に商品がある種類だけを、件数つきで出す */
function KindChips({
  handle,
  facets,
  active,
}: {
  handle: string;
  facets: Facet[];
  active: {slug: string; group: string} | null;
}) {
  const location = useLocation();
  const sort = new URLSearchParams(location.search).get('sort');
  const withSort = (to: string) =>
    sort ? `${to}${to.includes('?') ? '&' : '?'}sort=${encodeURIComponent(sort)}` : to;
  const activeFacet = active ? facets.find((f) => f.group.slug === active.group) : undefined;

  return (
    <nav aria-label="商品の種類" className="mb-10 space-y-3">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Chip to={withSort(categoryHref(handle))} active={!active} label="すべて" />
        </li>
        {facets.map((f) => (
          <li key={f.group.slug}>
            <Chip
              to={withSort(categoryHref(handle, f.group.slug))}
              active={active?.slug === f.group.slug}
              label={`${f.group.label}（${f.count}）`}
            />
          </li>
        ))}
      </ul>
      {activeFacet && activeFacet.kinds.length > 0 && (
        <ul className="flex flex-wrap gap-2 pl-3" style={{borderLeft: '2px solid var(--color-border)'}}>
          {activeFacet.kinds.map((k) => (
            <li key={k.kind.slug}>
              <Chip
                to={withSort(categoryHref(handle, k.kind.slug))}
                active={active?.slug === k.kind.slug}
                label={`${k.kind.label}（${k.count}）`}
                small
              />
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}

function Chip({to, active, label, small}: {to: string; active: boolean; label: string; small?: boolean}) {
  return (
    <Link
      to={to}
      prefetch="intent"
      aria-current={active ? 'page' : undefined}
      className={clsx('inline-block transition-opacity hover:opacity-70', small ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs font-bold')}
      style={{
        borderRadius: 'var(--radius)',
        backgroundColor: active ? 'var(--color-text)' : 'transparent',
        color: active ? 'var(--color-bg)' : 'var(--color-text)',
        border: '1px solid var(--color-border)',
      }}
    >
      {label}
    </Link>
  );
}

function FilteredGrid({
  filtered,
  brandId,
}: {
  filtered: {nodes: any[]; total: number; page: number; totalPages: number};
  brandId: string;
}) {
  const location = useLocation();
  const pageHref = (page: number) => {
    const params = new URLSearchParams(location.search);
    if (page <= 1) params.delete('page');
    else params.set('page', String(page));
    return `${location.pathname}?${params.toString()}`;
  };
  if (filtered.nodes.length === 0) {
    return (
      <div className="text-center py-24">
        <p className="text-sm tracking-widest" style={{color: 'var(--color-text-muted)'}}>
          商品がありません
        </p>
      </div>
    );
  }
  return (
    <>
      <div className="product-grid">
        {filtered.nodes.map((product: any) => (
          <ProductCard key={product.id} product={product} brandId={brandId} />
        ))}
      </div>
      {filtered.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-12 text-sm">
          {filtered.page > 1 && (
            <Link to={pageHref(filtered.page - 1)} className="btn-outline" prefetch="intent">
              前へ
            </Link>
          )}
          <span style={{color: 'var(--color-text-muted)'}}>
            {filtered.page} / {filtered.totalPages}
          </span>
          {filtered.page < filtered.totalPages && (
            <Link to={pageHref(filtered.page + 1)} className="btn-outline" prefetch="intent">
              次へ
            </Link>
          )}
        </div>
      )}
    </>
  );
}
