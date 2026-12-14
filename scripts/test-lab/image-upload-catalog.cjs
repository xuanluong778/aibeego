module.exports = [4, 8, 6, 6, 6, 12, 4].map((count, index) => ({
  id: `image-upload-stage-${index + 1}`,
  title: `Sharp upload · Bước ${index + 1}`,
  count,
  kind: 'unit',
  worker: 'image-upload-worker.cjs',
  description:
    'Ảnh fixture/Sharp thật, filesystem cô lập; không DB/provider/website writes. Cleanup riêng.',
}));
