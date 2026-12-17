import type {LegacyStorefront as Storefront} from '~/lib/storefront';
import type {BrandDefinition} from '~/lib/brands';

/**
 * コレクション一覧（/collections）に出す、このブランドのコレクションを集める。
 *
 * 1つのShopifyストアを複数ブランドで共有していて、CANVASWEARチャネルにも
 * Alo Lore のドレス用コレクションなどが公開されている（2026-12-17にAdminで確認）。
 * チャネルに公開されているだけでは当ブランドのものと言えないため、
 * 「表示できる商品が1点以上あり、そのすべてがブランドの全商品コレクション
 * （brands.ts の collections.all）に入っている」コレクションだけを当ブランドのものとする。
 * 1点でも他の商品が混ざっていれば出さない（他ブランドの商品が一覧から見えないように）。
 *
 * 問い合わせが多いので結果は長めにキャッシュする（1時間は新鮮扱い、その後1日は古い値を返しつつ更新）。
 */
export interface BrandCollection {
  handle: string;
  title: string;
  count: number;
}

const CACHE = {mode: 'public', maxAge: 60 * 60, staleWhileRevalidate: 60 * 60 * 23} as const;

const PRODUCT_IDS_QUERY = `#graphql
  query BrandCollectionProductIds(
    $handle: String!
    $after: String
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: 250, after: $after) {
        nodes { id }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`;

const COLLECTIONS_QUERY = `#graphql
  query BrandCollectionsPage(
    $after: String
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collections(first: 25, after: $after) {
      nodes {
        handle
        title
        products(first: 100) {
          nodes { id }
          pageInfo { hasNextPage endCursor }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

/** 想定外の無限ループ防止（コレクションは25件×40＝1,000件、商品は250件×20＝5,000件まで） */
const MAX_COLLECTION_PAGES = 40;
const MAX_PRODUCT_PAGES = 20;

type IdPage = {nodes: {id: string}[]; pageInfo: {hasNextPage: boolean; endCursor: string | null}};

async function productIdPage(
  storefront: Storefront,
  handle: string,
  after: string | null,
): Promise<IdPage | null> {
  const data: any = await storefront.query(PRODUCT_IDS_QUERY, {
    variables: {
      handle,
      after,
      country: storefront.i18n.country,
      language: storefront.i18n.language,
    },
    cache: storefront.CacheCustom(CACHE),
  });
  return data?.collection?.products ?? null;
}

/** ブランドの全商品コレクションに入っている商品IDをすべて集める */
async function allBrandProductIds(storefront: Storefront, handle: string) {
  const ids = new Set<string>();
  let after: string | null = null;
  for (let page = 0; page < MAX_PRODUCT_PAGES; page++) {
    const conn = await productIdPage(storefront, handle, after);
    if (!conn) throw new Error(`collection not found: ${handle}`);
    conn.nodes.forEach((n) => ids.add(n.id));
    if (!conn.pageInfo.hasNextPage) return ids;
    after = conn.pageInfo.endCursor;
  }
  throw new Error(`too many products in ${handle}`);
}

/**
 * 1つのコレクションの商品がすべてブランドの商品か調べ、そうなら件数を返す。
 * ブランド外の商品が見つかった時点で null を返して打ち切る。
 */
async function countIfBrandOnly(
  storefront: Storefront,
  handle: string,
  first: IdPage,
  brandIds: Set<string>,
): Promise<number | null> {
  let conn: IdPage | null = first;
  let count = 0;
  for (let page = 0; page < MAX_PRODUCT_PAGES && conn; page++) {
    if (conn.nodes.some((n) => !brandIds.has(n.id))) return null;
    count += conn.nodes.length;
    if (!conn.pageInfo.hasNextPage) return count;
    conn = await productIdPage(storefront, handle, conn.pageInfo.endCursor);
  }
  // 数え切れなかったものは、確かめられていないので出さない
  return null;
}

export async function getBrandCollections(
  storefront: Storefront,
  brand: Pick<BrandDefinition, 'collections' | 'nav'>,
): Promise<BrandCollection[]> {
  const allHandle = brand.collections.all;
  const brandIds = await allBrandProductIds(storefront, allHandle);

  const candidates: {handle: string; title: string; first: IdPage}[] = [];
  let after: string | null = null;
  for (let page = 0; page < MAX_COLLECTION_PAGES; page++) {
    const data: any = await storefront.query(COLLECTIONS_QUERY, {
      variables: {
        after,
        country: storefront.i18n.country,
        language: storefront.i18n.language,
      },
      cache: storefront.CacheCustom(CACHE),
    });
    const conn = data?.collections;
    if (!conn) break;
    for (const c of conn.nodes) {
      // 全商品コレクション自体は「全商品」ページで見せるので一覧には入れない
      if (c.handle === allHandle) continue;
      candidates.push({handle: c.handle, title: c.title, first: c.products});
    }
    if (!conn.pageInfo.hasNextPage) break;
    after = conn.pageInfo.endCursor;
  }

  const counts = await Promise.all(
    candidates.map((c) =>
      c.first.nodes.length === 0
        ? Promise.resolve(null)
        : countIfBrandOnly(storefront, c.handle, c.first, brandIds).catch(() => null),
    ),
  );

  // ナビに並べている順を先に、それ以外は名前順
  const navOrder = new Map(brand.nav.map((n, i) => [n.handle, i]));
  return candidates
    .map((c, i) => ({handle: c.handle, title: c.title, count: counts[i]}))
    .filter((c): c is BrandCollection => typeof c.count === 'number' && c.count > 0)
    .sort((a, b) => {
      const ai = navOrder.get(a.handle) ?? Infinity;
      const bi = navOrder.get(b.handle) ?? Infinity;
      if (ai !== bi) return ai - bi;
      return a.title.localeCompare(b.title, 'ja');
    });
}
