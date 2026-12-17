import {Link} from 'react-router';

export interface Crumb {
  label: string;
  /** 最後（現在のページ）は to を付けない */
  to?: string;
}

/** 画面に出すパンくず。「ホーム ＞ メンズ ＞ トップス ＞ 現在のページ」のように並べる */
export default function Breadcrumbs({items}: {items: Crumb[]}) {
  return (
    <nav aria-label="パンくずリスト" className="text-xs" style={{color: 'var(--color-text-muted)'}}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-2 min-w-0">
            {i > 0 && <span aria-hidden="true">›</span>}
            {item.to ? (
              <Link
                to={item.to}
                prefetch="intent"
                className="underline underline-offset-4 hover:opacity-70"
                style={{color: 'var(--color-text)'}}
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate max-w-[16rem] md:max-w-none">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
