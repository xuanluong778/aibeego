'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { StudioInput } from '@/types/content-ads-studio';
import { studioRequest } from './studio-client';
import styles from './content-ads-studio.module.css';
/** Only visible for an explicit Content Ads draft URL; never creates/publishes a campaign. */
export function StudioDraftInbox() {
  const params = useSearchParams(),
    id = params.get('contentAdsDraft');
  const [draft, setDraft] = useState<{ input: StudioInput; checkId?: string } | null>(null),
    [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    setDraft(null);
    setMessage('');
    if (id && /^[a-f0-9-]{36}$/.test(id))
      studioRequest<{ input: StudioInput; checkId?: string }>('/versions/' + id)
        .then((v) => {
          if (active) setDraft(v);
        })
        .catch(() => {
          if (active) setMessage('Bản nháp đã hết hạn hoặc bạn không có quyền truy cập.');
        });
    return () => {
      active = false;
    };
  }, [id]);
  if (!id) return null;
  return (
    <section className={styles.studio} aria-label="Bản nháp từ Content Ads Studio">
      <div className={styles.panel}>
        <h3>Bản nháp từ Content Ads Studio</h3>
        {draft ? (
          <>
            <p className={styles.note}>
              Nội dung được chuyển để bạn tiếp tục biên tập. Tạo chiến dịch và chọn tệp đăng trong
              công cụ Ads khi đã sẵn sàng.
            </p>
            <textarea
              aria-label="Nội dung nháp đã chuyển"
              readOnly
              value={[draft.input.headline, draft.input.primaryText, draft.input.cta]
                .filter(Boolean)
                .join('\n\n')}
            />
            <div className={styles.actions}>
              <button
                type="button"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(
                      [draft.input.headline, draft.input.primaryText, draft.input.cta]
                        .filter(Boolean)
                        .join('\n\n'),
                    )
                    .then(() => setMessage('Đã copy bản nháp.'))
                }
              >
                Copy bản nháp để sử dụng
              </button>
            </div>
          </>
        ) : (
          <p>{message || 'Đang tải bản nháp…'}</p>
        )}
        <p role="status">{draft ? message : ''}</p>
      </div>
    </section>
  );
}
