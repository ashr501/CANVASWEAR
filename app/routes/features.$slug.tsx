import {type LoaderFunctionArgs} from 'react-router';
import {useLoaderData} from 'react-router';
import {getSeoMeta} from '~/lib/shopify-ui';
import {PRODUCT_CARD_FRAGMENT} from '~/lib/queries';
import ProductCard from '~/components/ProductCard';
import {getBrandConfig} from '~/lib/brand.server';
import {FEATURES, buildFeatureProductsQuery} from '~/lib/features';
import {breadcrumbJsonLd, originOf, titleTemplate} from '~/lib/seo';
import Breadcrumbs from '~/components/Breadcrumbs';

/**
 * トップのヒーロー画像から開く特集ページ。
 * 見出し画像・短い紹介文・商品一覧だけを出す（中身は app/lib/features.ts）。
 */
export const meta = ({data}: any) => {
  if (!data?.feature) return [{title: '特集'}];
  const {feature, image, brandName, origin, slug, seoUrl} = data;
  return getSeoMeta({
    title: feature.title,
    titleTemplate: titleTemplate(brandName),
    description: feature.lead,
    url: seoUrl,
    media: image?.url?.startsWith('/') ? `${origin}${image.url}` : image?.url,
    jsonLd: [
      breadcrumbJsonLd(origin, [
        {name: 'ホーム', path: '/'},
        {name: feature.title, path: `/features/${slug}`},
      ]),
    ],
  });
};

export async function loader({params, request, context}: LoaderFunctionArgs) {
  const slug = params.slug ?? '';
  const brand = getBrandConfig(context.env, request);
  const feature = Object.hasOwn(FEATURES, slug) ? FEATURES[slug] : undefined;
  if (!feature || feature.brand !== brand.id) {
    throw new Response('Not found', {status: 404});
  }
  const slide = brand.copy.heroSlides?.find((s) => s.feature === slug);

  const variables: Record<string, string> = {};
  feature.handles.forEach((h, i) => {
    variables[`h${i}`] = h;
  });
  const data: Record<string, any> = await context.storefront.query(
    buildFeatureProductsQuery(feature.handles.length, PRODUCT_CARD_FRAGMENT),
    {
      variables: {
        ...variables,
        country: context.storefront.i18n.country,
        language: context.storefront.i18n.language,
      },
      cache: context.storefront.CacheShort(),
    },
  );

  // 公開されていない（null）・売り切れの商品は出さない。同じ商品の重複も除く
  const seen = new Set<string>();
  const products = feature.handles
    .map((_, i) => data?.[`p${i}`])
    .filter((p) => {
      if (!p || !p.availableForSale || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });

  return {
    feature: {title: feature.title, lead: feature.lead},
    image: slide ? {url: slide.url, alt: slide.alt} : null,
    products,
    brandId: brand.id,
    brandName: brand.name,
    origin: originOf(request),
    seoUrl: request.url,
    slug,
  };
}

export default function FeaturePage() {
  const {feature, image, products, brandId} = useLoaderData<typeof loader>();

  return (
    <div>
      <div className="container-brand pt-6 md:pt-10">
        {/* 特集はShopifyのコレクションではないので、コレクション一覧の下には置かない */}
        <div className="mb-4">
          <Breadcrumbs items={[{label: 'ホーム', to: '/'}, {label: `特集：${feature.title}`}]} />
        </div>
        {image && (
          <img
            src={image.url}
            alt={image.alt}
            width={1600}
            height={960}
            className="block w-full h-auto object-cover"
            style={{
              aspectRatio: '5 / 3',
              borderRadius: 'var(--hero-radius, 28px)',
              border: '1px solid var(--color-border)',
            }}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        )}
        <div className="max-w-2xl mt-7 md:mt-10">
          <h1
            style={{
              fontFamily: 'var(--font-heading)',
              fontWeight: 900,
              fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
              lineHeight: 1.3,
              color: 'var(--color-text)',
            }}
          >
            {feature.title}
          </h1>
          <p
            className="mt-4 text-[15px] leading-loose"
            style={{fontFamily: 'var(--font-body)', color: 'var(--color-text-muted)'}}
          >
            {feature.lead}
          </p>
        </div>
      </div>

      <div className="section-pad">
        <div className="container-brand">
          {products.length === 0 ? (
            <p className="text-center py-16 text-sm" style={{color: 'var(--color-text-muted)'}}>
              いまご案内できる商品がありません
            </p>
          ) : (
            <div className="product-grid">
              {products.map((product: any) => (
                <ProductCard key={product.id} product={product} brandId={brandId} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
