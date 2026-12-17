import {useEffect, useState} from 'react';
import {Link} from 'react-router';

export interface HeroSlide {
  url: string;
  alt: string;
  /** 画像の左下に出す場面名（例：フラのチームで） */
  caption: string;
  /** クリック先の特集ページ（/features/<feature>） */
  feature?: string;
}

const INTERVAL_MS = 5000;

/**
 * トップのヒーロー画像を、数枚のお揃い写真でゆっくり切り替える。
 * - フェードで切り替え、5秒ごとに次へ進む
 * - マウスを乗せている間・キーボードで操作している間・タブが裏にある間は止める
 * - 点で場面を選んだあとは、自動では切り替えない
 * - 「動きを減らす」設定の人には自動で切り替えない（点のボタンで手動で切り替えられる）
 * - 文字は画像に焼き込まず、ここでHTMLとして出す（スマホでも読めるように）
 * - feature があるスライドは、画像をクリック（Enter）すると特集ページへ進む。
 *   リンクは表示中のスライドの1つだけを置くので、隠れたスライドにフォーカスは移らない。
 *   切り替えの点（ボタン）はリンクの外に置く（ボタンをリンクの中に入れない）
 */
export default function HeroSlideshow({slides}: {slides: HeroSlide[]}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // 点で選んだあとは自動で切り替えない（選んだ場面を見ている途中で変わらないように）
  const [stopped, setStopped] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (paused || stopped || reducedMotion || slides.length < 2) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setIndex((i) => (i + 1) % slides.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, stopped, reducedMotion, slides.length]);

  const current = slides[index];
  const href = current.feature ? `/features/${current.feature}` : null;

  const dots = slides.map((slide, i) => (
    <button
      key={slide.url}
      type="button"
      onClick={() => {
        setIndex(i);
        setStopped(true);
      }}
      aria-label={`${i + 1}枚目：${slide.caption}`}
      aria-current={i === index}
      className="flex items-center justify-center w-6 h-6"
    >
      <span
        aria-hidden="true"
        className="block rounded-full"
        style={{
          width: i === index ? 18 : 7,
          height: 7,
          backgroundColor: i === index ? 'var(--color-primary)' : 'var(--color-text-muted)',
          opacity: i === index ? 1 : 0.45,
          transition: reducedMotion ? 'none' : 'width 300ms var(--ease, ease)',
        }}
      />
    </button>
  ));

  return (
    // 画像のリンク・点・スマホの場面名のどれかにフォーカスがある間は切り替えない
    <div onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <figure
        className="relative overflow-hidden"
        style={{
          borderRadius: 'var(--hero-radius, 28px)',
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--color-border)',
          boxShadow: '0 24px 60px rgba(31, 27, 24, 0.08)',
          aspectRatio: '5 / 3',
        }}
        aria-roledescription="スライドショー"
        aria-label="お揃いの仕上がりイメージ"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {slides.map((slide, i) => (
          <img
            key={slide.url}
            src={slide.url}
            alt={slide.alt}
            width={1600}
            height={960}
            aria-hidden={i !== index}
            className="absolute inset-0 w-full h-full object-cover"
            style={{
              opacity: i === index ? 1 : 0,
              transition: reducedMotion ? 'none' : 'opacity 900ms var(--ease, ease)',
            }}
            loading={i === 0 ? 'eager' : 'lazy'}
            fetchPriority={i === 0 ? 'high' : 'auto'}
            decoding="async"
          />
        ))}
        {href ? (
          <Link
            to={href}
            prefetch="intent"
            className="absolute inset-0 block focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4"
            style={{borderRadius: 'inherit', outlineColor: 'var(--color-primary)'}}
            aria-label={`${current.caption}（特集を見る）`}
          >
            <span
              className="hidden md:inline-flex items-center gap-1.5 absolute left-5 bottom-5 px-3.5 py-1.5 rounded-full text-xs font-medium"
              style={{backgroundColor: 'var(--color-text)', color: 'var(--color-bg)'}}
              aria-hidden="true"
            >
              {current.caption}
              <span>→</span>
            </span>
          </Link>
        ) : null}
        {/* 点で切り替えたときに、読み上げで場面名を伝える（スマホは画像の下の場面名が受け持つ） */}
        {href ? (
          <p className="sr-only hidden md:block" aria-live={paused || stopped || reducedMotion ? 'polite' : 'off'}>
            {current.caption}
          </p>
        ) : (
          <figcaption
            className="hidden md:block absolute left-5 bottom-5 px-3.5 py-1.5 rounded-full text-xs font-medium"
            style={{backgroundColor: 'var(--color-text)', color: 'var(--color-bg)'}}
            aria-live={paused || stopped || reducedMotion ? 'polite' : 'off'}
          >
            {current.caption}
          </figcaption>
        )}
        {slides.length > 1 && (
          <div
            className="hidden md:flex absolute right-5 bottom-5 z-10 items-center gap-1 px-2 py-1.5 rounded-full"
            style={{backgroundColor: 'rgba(255,255,255,0.85)'}}
          >
            {dots}
          </div>
        )}
      </figure>
      {/* スマホでは場面名と切り替えの点を画像の下に出す（画像に重ねると人物や点とぶつかるため） */}
      <div className="md:hidden mt-2.5 flex items-center justify-between gap-3">
        <p className="text-[13px] font-bold" style={{color: 'var(--color-text)'}} aria-live={paused || stopped || reducedMotion ? 'polite' : 'off'}>
          {href ? (
            <Link to={href} className="inline-flex items-center gap-1 py-2 underline underline-offset-4">
              {current.caption}
              <span aria-hidden="true">→</span>
            </Link>
          ) : (
            current.caption
          )}
        </p>
        {slides.length > 1 && <div className="flex items-center shrink-0">{dots}</div>}
      </div>
    </div>
  );
}
