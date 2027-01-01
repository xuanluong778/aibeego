module.exports = [4, 8, 6, 6, 6, 12, 4]
  .map((count, index) => ({
    id: `image-upload-stage-${index + 1}`,
    title: `Sharp upload · Bước ${index + 1}`,
    count,
    kind: 'unit',
    worker: 'image-upload-worker.cjs',
    description:
      'Ảnh fixture/Sharp thật, filesystem cô lập; không DB/provider/website writes. Cleanup riêng.',
  }))
  .concat(
    [1, 3, 4].map((number) => ({
      id: `image-upload-stage-3-case-${number}`,
      title: `Sharp upload · IMG-3-${number} (gate riêng)`,
      count: 1,
      kind: 'unit',
      worker: 'image-upload-worker.cjs',
      description: 'Contract gốc giữ nguyên; setup/cleanup riêng trước khi chuyển case.',
    })),
    [
      {
        id: 'image-upload-fixture-guards',
        title: 'Sharp upload · Kiểm chứng quota và lỗi COMMIT thực',
        count: 2,
        kind: 'unit',
        worker: 'image-upload-worker.cjs',
        description:
          'Không stub quota; xác nhận lỗi COMMIT xảy ra sau file/ledger write và rollback sạch.',
      },
    ],
  );
