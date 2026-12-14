import { useEffect, useId, useState } from 'react';
import type { Field } from '../../hooks/useForm';
import { Icon } from './Icon';

export const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface CoverFieldProps extends Field<File | null> {
  /** The cover that is in use now, if there is one. */
  currentUrl?: string;
  hint: string;
}

/** Picks an image and shows how the cover will look before it is uploaded. */
export const CoverField = (props: CoverFieldProps) => {
  const { name, value, error, onChange, currentUrl, hint } = props;
  const id = useId();
  const [previewUrl, setPreviewUrl] = useState<string>();
  const shownUrl = value && !error ? previewUrl : currentUrl;

  // The browser keeps the image in memory until its address is given back.
  useEffect(() => () => URL.revokeObjectURL(previewUrl ?? ''), [previewUrl]);

  return (
    <div className="field">
      <span className="field-label">Cover image</span>
      <div className="cover-field">
        {shownUrl ? (
          <img className="cover" src={shownUrl} alt="Cover preview" width={120} height={180} />
        ) : (
          <div className="cover cover-empty">No cover yet</div>
        )}
        <div>
          <input
            id={id}
            type="file"
            name={name}
            className="visually-hidden"
            accept={COVER_TYPES.join(',')}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-message`}
            onChange={({ target }) => {
              const file = target.files?.[0];
              if (!file) return;
              setPreviewUrl(URL.createObjectURL(file));
              onChange(file);
            }}
          />
          <label htmlFor={id} className="button">
            <Icon name="upload" size={18} />
            {value || currentUrl ? 'Choose another image' : 'Choose an image'}
          </label>
          {value && <p className="file-name">{value.name}</p>}
          <p id={`${id}-message`} className={error ? 'field-error' : 'field-hint'}>
            {error ?? hint}
          </p>
        </div>
      </div>
    </div>
  );
};
