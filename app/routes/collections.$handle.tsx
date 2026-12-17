import {type LoaderFunctionArgs} from 'react-router';
import {Await, useLoaderData, useOutletContext} from 'react-router';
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

export const meta = ({data}: any) => {
  if (!data?.collection) return [{title: 'コレクション'}];
  const {collection, seoUrl, brandName, origin, handle, brandId} = data;
  const canonical = seoUrl.split('?')[0];

  return getSeoMeta({
    title: collection.title,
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
      breadcrumbJsonLd(origin, [
        {name: 'ホーム', path: '/'},
        brandId === 'custom-print'
          ? {name: 'コレクション一覧', path: '/collections'}
          : {name: '全商品', path: '/products'},
        {name: collection.title, path: `/collections/${handle}`},
      ]),
      // 一覧の中身をGoogleに伝える。リッチリザルトの対象になりうる
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: (collection.products?.nodes ?? [])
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

  return ({
    // 総件数は数えるのに時間がかかるので、一覧を先に返して後から流し込む
    count: countCollection(context.storefront, handle).catch(() => null),
    collection: collection.collection,
    brandId: brand.id,
    brandName: brand.name,
    origin: originOf(request),
    seoUrl: request.url,
    handle,
  });
}

export default function CollectionPage() {
  const {collection, brandId, handle, count} = useLoaderData<typeof loader>();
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
          {brandId === 'custom-print' && (
            <div className="mb-6">
              <Breadcrumbs
                items={[
                  {label: 'ホーム', to: '/'},
                  {label: 'コレクション一覧', to: '/collections'},
                  {label: collection.title},
                ]}
              />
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
            {collection.title}
          </h1>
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
          {collection.description && (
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

          {collection.products.nodes.length === 0 ? (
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
