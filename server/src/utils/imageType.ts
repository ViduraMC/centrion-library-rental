const IMAGE_SIGNATURES = [
  {
    type: 'image/jpeg',
    matches: (file: Buffer) => file.subarray(0, 3).toString('hex') === 'ffd8ff',
  },
  {
    type: 'image/png',
    matches: (file: Buffer) => file.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
  },
  {
    type: 'image/webp',
    matches: (file: Buffer) =>
      file.toString('latin1', 0, 4) === 'RIFF' && file.toString('latin1', 8, 12) === 'WEBP',
  },
];

/** Detects the image type from the file content, because the uploaded name and type can lie. */
export const detectImageType = (file: Buffer): string | undefined =>
  IMAGE_SIGNATURES.find(({ matches }) => matches(file))?.type;
