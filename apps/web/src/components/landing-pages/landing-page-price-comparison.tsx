import { templatePriceOffer, validateSimplePricePair } from '@marketingspa/shared';

/** Display-only: all money is plain text; a discount is derived from two numeric VND amounts. */
export function LandingPagePriceComparison({
  originalPrice,
  price,
  center = false,
}: {
  originalPrice?: string;
  price?: string;
  center?: boolean;
}) {
  let originalLabel: string | undefined;
  let percentLabel: string | undefined;
  const preferShortD =
    typeof originalPrice === 'string' &&
    originalPrice.trim().endsWith('đ') &&
    !originalPrice.trim().toLowerCase().endsWith('vnđ');
  try {
    if (preferShortD) {
      const pair = validateSimplePricePair(originalPrice, price);
      if (
        pair.originalAmount !== null &&
        pair.saleAmount !== null &&
        pair.originalAmount > pair.saleAmount
      ) {
        originalLabel = pair.originalLabel;
        percentLabel = pair.percentLabel;
      }
    } else {
      const offer = templatePriceOffer({ originalPrice, salePrice: price });
      if (offer && offer.sale !== undefined) {
        originalLabel = offer.originalLabel;
        percentLabel = offer.percentLabel;
      }
    }
  } catch {
    try {
      const pair = validateSimplePricePair(originalPrice, price);
      if (
        pair.originalAmount !== null &&
        pair.saleAmount !== null &&
        pair.originalAmount > pair.saleAmount
      ) {
        originalLabel = pair.originalLabel;
        percentLabel = pair.percentLabel;
      }
    } catch {
      return null;
    }
  }
  if (!originalLabel) return null;
  return (
    <div
      data-lp-price-comparison
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: center ? 'center' : 'flex-start',
        gap: '0.5rem',
        marginBlock: '0.5rem',
        fontSize: '0.95rem',
        lineHeight: 1.5,
      }}
    >
      <del
        aria-label={`Giá gốc ${originalLabel}`}
        style={{ opacity: 0.75, textDecoration: 'line-through' }}
      >
        {originalLabel}
      </del>
      {percentLabel && (
        <strong
          style={{
            display: 'inline-block',
            padding: '0.15rem 0.65rem',
            borderRadius: '999px',
            background: '#fff1f2',
            color: '#9f1239',
            fontWeight: 800,
            fontSize: '0.85rem',
          }}
        >
          Giảm {percentLabel}
        </strong>
      )}
    </div>
  );
}
