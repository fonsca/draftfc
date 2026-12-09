import React, { useEffect, useMemo, useRef, useState } from "react";

export interface ClubOption {
  club_id: number;
  club_name: string;
  league_name: string;
}

interface ClubSearchSelectProps {
  clubs: ClubOption[];
  value: number | string;
  onChange: (clubId: number) => void;
  usedClubIds?: Set<number>;
  placeholder?: string;
}

function normalizeText(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function ClubSearchSelect({
  clubs,
  value,
  onChange,
  usedClubIds,
  placeholder = "Pesquisar clube, liga ou ID (ex: Real Madrid, Bohemians)...",
}: ClubSearchSelectProps) {
  const numericValue = Number(value) || 0;
  const selectedClub = useMemo(
    () => clubs.find((c) => c.club_id === numericValue) || null,
    [clubs, numericValue]
  );

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return clubs.slice(0, 40);
    return clubs
      .filter((c) => {
        const hay = normalizeText(`${c.club_name} ${c.league_name} ${c.club_id}`);
        return hay.includes(q);
      })
      .slice(0, 40);
  }, [clubs, query]);

  const manualNumericQuery = /^\d+$/.test(query.trim()) ? Number(query.trim()) : 0;
  const hasExactMatch =
    manualNumericQuery > 0 && filtered.some((c) => c.club_id === manualNumericQuery);

  const displayValue = open
    ? query
    : selectedClub
    ? `${selectedClub.club_name} (${selectedClub.league_name}) — ID ${selectedClub.club_id}`
    : numericValue > 0
    ? `ID #${numericValue}`
    : "";

  const handleSelect = (clubId: number) => {
    onChange(clubId);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={wrapRef} className="club-select-wrap">
      <div className="club-select-input-row">
        <input
          type="text"
          className="input-field club-select-input"
          placeholder={placeholder}
          value={displayValue}
          onFocus={() => {
            setOpen(true);
            setQuery("");
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              setQuery("");
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (filtered.length > 0) {
                handleSelect(filtered[0].club_id);
              } else if (manualNumericQuery > 0) {
                handleSelect(manualNumericQuery);
              }
            }
          }}
        />
        {numericValue > 0 && !open && (
          <button
            type="button"
            className="club-select-clear"
            title="Trocar clube"
            onClick={() => {
              setOpen(true);
              setQuery("");
            }}
          >
            ✎
          </button>
        )}
      </div>

      {open && (
        <div className="club-select-dropdown">
          {filtered.length === 0 && manualNumericQuery === 0 ? (
            <div className="club-select-empty">Nenhum clube encontrado para "{query}".</div>
          ) : (
            <>
              {filtered.map((club) => {
                const isSelected = club.club_id === numericValue;
                const isUsedByOther = Boolean(
                  usedClubIds?.has(club.club_id) && !isSelected
                );
                return (
                  <button
                    key={club.club_id}
                    type="button"
                    className={`club-select-option ${isSelected ? "selected" : ""} ${
                      isUsedByOther ? "in-use" : ""
                    }`}
                    onClick={() => handleSelect(club.club_id)}
                  >
                    <div className="club-select-main">
                      <span className="club-select-name">{club.club_name}</span>
                      <span className="club-select-league">{club.league_name}</span>
                    </div>
                    <div className="club-select-meta">
                      {isUsedByOther && <span className="club-select-warn">Em uso</span>}
                      <span className="club-select-id">ID {club.club_id}</span>
                    </div>
                  </button>
                );
              })}

              {manualNumericQuery > 0 && !hasExactMatch && (
                <button
                  type="button"
                  className="club-select-option"
                  onClick={() => handleSelect(manualNumericQuery)}
                >
                  <div className="club-select-main">
                    <span className="club-select-name">
                      Usar ID manual #{manualNumericQuery}
                    </span>
                    <span className="club-select-league">Clube informado manualmente</span>
                  </div>
                  <span className="club-select-id">ID {manualNumericQuery}</span>
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}