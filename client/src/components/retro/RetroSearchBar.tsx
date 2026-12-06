import type { FormEvent } from 'react';
import { Search } from 'lucide-react';

interface RetroSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
}

export function RetroSearchBar({
  value,
  onChange,
  placeholder = 'Search matches, teams, or venues...',
  onSubmit,
}: RetroSearchBarProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit?.();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="retro-kraft-panel flex items-center gap-3 rounded-sm border border-[#B6A58F] px-3 py-2.5"
    >
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 flex-1 rounded-xs border border-[#B6A58F] bg-[#FBF8F3] px-3 text-sm text-[#403A36] placeholder:italic placeholder:font-serif placeholder:text-[#8A7B6D] focus:border-[#403631] focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Search"
        className="retro-scallop flex h-9 w-9 shrink-0 items-center justify-center bg-[#403631] text-[#F8F3EA] transition hover:bg-[#52453E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#403631] cursor-pointer"
      >
        <Search className="h-4 w-4" />
      </button>
    </form>
  );
}
