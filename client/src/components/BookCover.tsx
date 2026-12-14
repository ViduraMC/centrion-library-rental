import { getCoverUrl } from '../api';

interface BookCoverProps {
  coverImageId: string;
  /** Leave it out where the title stands next to the cover. */
  alt?: string;
  size: 'small' | 'medium' | 'large';
}

const WIDTHS = { small: 48, medium: 80, large: 320 };
const HEIGHT_PER_WIDTH = 1.5;

export const BookCover = ({ coverImageId, alt = '', size }: BookCoverProps) => (
  <img
    className="cover"
    src={getCoverUrl(coverImageId)}
    alt={alt}
    width={WIDTHS[size]}
    height={WIDTHS[size] * HEIGHT_PER_WIDTH}
  />
);
