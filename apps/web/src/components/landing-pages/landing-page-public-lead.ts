export type PublicLeadInterpretResult = {
  ok: boolean;
  message: string;
  skipped: boolean;
  submissionId: string | null;
  duplicateSubmission: boolean;
};

/** Decide whether a public lead response may show the success banner. */
export function interpretPublicLeadResponse(
  status: number,
  body: {
    ok?: boolean;
    message?: string;
    skipped?: boolean;
    submissionId?: string | null;
    duplicateSubmission?: boolean;
  } | null,
): PublicLeadInterpretResult {
  if (status < 200 || status >= 300 || !body || body.ok === false) {
    return {
      ok: false,
      message: body?.message || 'Không gửi được. Thử lại.',
      skipped: false,
      submissionId: null,
      duplicateSubmission: false,
    };
  }
  const skipped = body.skipped === true;
  const submissionId =
    typeof body.submissionId === 'string' && body.submissionId.trim()
      ? body.submissionId.trim().slice(0, 120)
      : null;
  return {
    ok: true,
    message: skipped ? 'Đã ghi nhận.' : 'Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.',
    skipped,
    submissionId,
    duplicateSubmission: body.duplicateSubmission === true,
  };
}
