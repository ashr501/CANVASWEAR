import type {LegacyStorefront as Storefront} from '~/lib/storefront';
import {PRODUCT_CARD_FRAGMENT} from '~/lib/queries';

/**
 * コレクションの商品をすべて集める（詳細カテゴリーの絞り込みと件数に使う）。
 * Storefrontには商品名で絞る条件が無いため、250件ずつたどって全件を取り、サーバー側で分ける。
 * ページングの途中で漏れないよう hasNextPage が false になるまでたどり、
 * 上限に達したら「全部は数えられていない」として null を返す（呼び出し側は絞り込みを出さない）。
 */
const QUERY = `#graphql
  query CollectionAllProducts(
    $handle: String!
    $after: String
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: 250, after: $after, sortKey: $sortKey, reverse: $reverse) {
        nodes { ...ProductCard }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
  ${PRODUCT_CARD_FRAGMENT}
`;

/** 250件×8＝2,000件まで（CANVASWEARSで一番多いレディースでも約330件） */
const MAX_PAGES = 8;

export async function getAllCollectionProducts(
  storefront: Storefront,
  handle: string,
  sort: {sortKey?: string; reverse?: boolean} = {},
): Promise<any[] | null> {
  const all: any[] = [];
  let after: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const data: any = await storefront.query(QUERY, {
      variables: {
        handle,
        after,
        sortKey: sort.sortKey ?? 'COLLECTION_DEFAULT',
        reverse: sort.reverse ?? false,
        country: storefront.i18n.country,
        language: storefront.i18n.language,
      },
      // 分類の変更（タグの訂正など）が早めに反映されるよう、一覧と同じ短めのキャッシュにする
      cache: storefront.CacheShort(),
    });
    const conn = data?.collection?.products;
    if (!conn) return null;
    all.push(...conn.nodes);
    if (!conn.pageInfo.hasNextPage) return all;
    after = conn.pageInfo.endCursor;
  }
  return null;
}
