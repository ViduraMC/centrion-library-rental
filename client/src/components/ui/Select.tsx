import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';

const TYPE_AHEAD_RESET_MS = 600;
const HANDLED_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '];

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  isLabelHidden?: boolean;
}

/** A dropdown in the style of the app. It follows the WAI-ARIA select-only combobox pattern. */
export const Select = ({ label, value, options, onChange, isLabelHidden = false }: SelectProps) => {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const selectedIndex = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (isOpen) listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, activeIndex]);

  const open = () => {
    setActiveIndex(Math.max(selectedIndex, 0));
    setIsOpen(true);
  };

  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setIsOpen(false);
  };

  /** Jumps to the first option that starts with the letters typed just now. */
  const findByTyping = (character: string) => {
    const now = Date.now();
    const isContinued = now - typed.current.at < TYPE_AHEAD_RESET_MS;
    const text = (isContinued ? typed.current.text : '') + character.toLowerCase();
    typed.current = { text, at: now };
    const match = options.findIndex((option) => option.label.toLowerCase().startsWith(text));
    if (match >= 0) setActiveIndex(match);
  };

  const moveTo = (key: string) => {
    const last = options.length - 1;
    const targets: Record<string, number> = {
      Home: 0,
      End: last,
      ArrowDown: Math.min(activeIndex + 1, last),
      ArrowUp: Math.max(activeIndex - 1, 0),
    };
    setActiveIndex(targets[key] ?? activeIndex);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (key === 'Escape') setIsOpen(false);
    const isCharacter = key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey;
    if (!isCharacter && !HANDLED_KEYS.includes(key)) return;

    event.preventDefault();
    if (!isOpen) open();
    if (isCharacter) findByTyping(key);
    else if (!isOpen) return;
    else if (key === 'Enter' || key === ' ') choose(activeIndex);
    else moveTo(key);
  };

  return (
    <div className="field select">
      <span id={`${id}-label`} className={isLabelHidden ? 'visually-hidden' : 'field-label'}>
        {label}
      </span>
      <button
        type="button"
        role="combobox"
        className="select-button"
        aria-labelledby={`${id}-label ${id}-value`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-activedescendant={isOpen ? `${id}-${activeIndex}` : undefined}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        onKeyDown={handleKeyDown}
        onBlur={() => setIsOpen(false)}
      >
        <span id={`${id}-value`}>{options[selectedIndex]?.label ?? 'Choose'}</span>
        <Icon name="chevronDown" size={18} />
      </button>
      {isOpen && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-labelledby={`${id}-label`}
          className="select-list"
          // Keeps the focus on the button, so a click on an option does not count as leaving.
          onMouseDown={(event) => event.preventDefault()}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === selectedIndex}
              className={index === activeIndex ? 'is-active' : undefined}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(index)}
            >
              {option.label}
              {index === selectedIndex && <Icon name="check" size={18} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
