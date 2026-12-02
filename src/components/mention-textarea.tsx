"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";

export type MentionOption = { handle: string; name: string; description: string; group: string };

/** The "@partial" word just before the caret, if any. */
function activeQuery(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const match = /(^|\s)@([a-z0-9-]{0,40})$/i.exec(before);
  if (!match) return null;
  return { start: caret - (match[2] ?? "").length - 1, query: (match[2] ?? "").toLowerCase() };
}

/**
 * Text box where typing @ lists agents. Choosing one inserts @handle into the text.
 * Arrow keys move, Enter or Tab chooses, Escape closes.
 */
export function MentionTextarea({
  id,
  name,
  value,
  onChange,
  options,
  placeholder,
  maxLength,
  required,
  onSubmitShortcut,
  label,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: MentionOption[];
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
  onSubmitShortcut?: () => void;
  label: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = useState(0);

  const matches = useMemo(() => {
    if (query === null) return [];
    const q = query.query;
    return options
      .filter((option) => q === "" || option.handle.includes(q) || option.name.toLowerCase().includes(q) || option.group.toLowerCase().includes(q))
      .slice(0, 12);
  }, [options, query]);

  const update = (text: string, caret: number) => {
    onChange(text);
    setQuery(activeQuery(text, caret));
    setActive(0);
  };

  const choose = (option: MentionOption) => {
    const element = ref.current;
    if (query === null || element === null) return;
    const caret = element.selectionStart ?? value.length;
    const text = `${value.slice(0, query.start)}@${option.handle} ${value.slice(caret)}`;
    const nextCaret = query.start + option.handle.length + 2;
    onChange(text);
    setQuery(null);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (matches.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((index) => (index + 1) % matches.length);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((index) => (index - 1 + matches.length) % matches.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        const option = matches[active];
        if (option) {
          event.preventDefault();
          choose(option);
          return;
        }
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setQuery(null);
        return;
      }
    }
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) onSubmitShortcut?.();
  };

  const open = matches.length > 0;
  return (
    <div className="mention">
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        name={name}
        value={value}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-describedby={`${listId}-hint`}
        onChange={(event) => update(event.target.value, event.target.selectionStart ?? event.target.value.length)}
        onClick={(event) => setQuery(activeQuery(value, event.currentTarget.selectionStart ?? value.length))}
        onKeyDown={onKeyDown}
        onBlur={() => setTimeout(() => setQuery(null), 150)}
      />
      <span id={`${listId}-hint`} className="visually-hidden">
        Type @ to choose an agent.
      </span>
      {open && (
        <ul id={listId} role="listbox" className="mention-list" aria-label="Agents">
          {matches.map((option, index) => (
            <li
              key={option.handle}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? "active" : undefined}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(option);
              }}
              onMouseEnter={() => setActive(index)}
            >
              <span>
                <strong>@{option.handle}</strong> <span className="muted">{option.name}</span>
              </span>
              <span className="small muted">
                {option.group} · {option.description}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
