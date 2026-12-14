import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

const SEARCH_DELAY_MS = 250;

interface SearchInputProps {
  label: string;
  placeholder: string;
  maxLength: number;
  /** The search that is active now, usually from the URL. */
  value: string;
  /** Called while the user types, after a short pause. Keep the function stable. */
  onSearch: (text: string) => void;
}

/** Searches while the user types, without a button. */
export const SearchInput = (props: SearchInputProps) => {
  const { label, placeholder, maxLength, value, onSearch } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value);
  const [sentText, setSentText] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // The value also changes from outside, for example with the back button. The echo of our own
  // search is ignored, because the user may have typed more letters since.
  if (value !== lastValue) {
    setLastValue(value);
    if (value !== sentText) {
      setSentText(value);
      setText(value);
    }
  }

  useEffect(() => {
    const search = text.trim();
    if (search === sentText) return undefined;
    const timer = setTimeout(() => {
      setSentText(search);
      onSearch(search);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, sentText, onSearch]);

  return (
    <div className="input search" role="search">
      <Icon name="search" />
      <input
        ref={inputRef}
        type="search"
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        maxLength={maxLength}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {text && (
        <button
          type="button"
          className="icon-button"
          aria-label="Clear search"
          onClick={() => {
            setText('');
            inputRef.current?.focus();
          }}
        >
          <Icon name="close" />
        </button>
      )}
    </div>
  );
};
