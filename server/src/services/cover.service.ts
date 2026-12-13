import mongoose, { type Types } from 'mongoose';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { ERROR_CODES, HTTP_STATUS } from '../constants/index.js';
import { AppError, notFound } from '../utils/AppError.js';
import { detectImageType } from '../utils/imageType.js';

const COVER_BUCKET = 'covers';

const getBucket = () => {
  if (!mongoose.connection.db) throw new Error('The database is not connected');
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: COVER_BUCKET });
};

export const saveCover = async (file: Buffer, filename: string): Promise<Types.ObjectId> => {
  const contentType = detectImageType(file);
  if (!contentType) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
      'The cover must be a JPEG, PNG or WebP image',
    );
  }
  const upload = getBucket().openUploadStream(filename, { metadata: { contentType } });
  await pipeline(Readable.from([file]), upload);
  return upload.id;
};

export const deleteCover = (id: Types.ObjectId): Promise<void> => getBucket().delete(id);

export const deleteAllCovers = async (): Promise<void> => {
  const bucket = getBucket();
  for await (const { _id } of bucket.find()) await bucket.delete(_id);
};

export const openCover = async (id: string) => {
  const bucket = getBucket();
  const [file] = await bucket.find({ _id: new mongoose.Types.ObjectId(id) }).toArray();
  if (!file) throw notFound('Cover');
  return {
    stream: bucket.openDownloadStream(file._id),
    contentType: String(file.metadata?.contentType),
    length: file.length,
  };
};
