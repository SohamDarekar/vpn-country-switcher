"""Country name normalisation.

servers.json uses Surfshark/Gluetun spellings (e.g. "Marocco", "Czech Republic").
The public-IP lookup may report other spellings or ISO codes. Everything is
mapped onto the servers.json spelling before comparing.
"""

from __future__ import annotations

import unicodedata

# Other spelling (casefolded, accents stripped) -> servers.json spelling.
ALIASES: dict[str, str] = {
    "czechia": "Czech Republic",
    "morocco": "Marocco",
    "korea": "South Korea",
    "republic of korea": "South Korea",
    "korea, republic of": "South Korea",
    "macao": "Macau",
    "turkiye": "Turkey",
    "usa": "United States",
    "us": "United States",
    "united states of america": "United States",
    "uk": "United Kingdom",
    "great britain": "United Kingdom",
    "uae": "United Arab Emirates",
    "viet nam": "Vietnam",
    "the netherlands": "Netherlands",
    "macedonia": "North Macedonia",
    "republic of moldova": "Moldova",
    "moldova, republic of": "Moldova",
    "lao people's democratic republic": "Laos",
    "brunei darussalam": "Brunei",
    "bosnia & herzegovina": "Bosnia and Herzegovina",
    "slovekia": "Slovakia",  # Surfshark retroloc typo
}

ISO2: dict[str, str] = {
    "AL": "Albania", "DZ": "Algeria", "AD": "Andorra", "AR": "Argentina", "AM": "Armenia",
    "AU": "Australia", "AT": "Austria", "AZ": "Azerbaijan", "BS": "Bahamas", "BD": "Bangladesh",
    "BE": "Belgium", "BZ": "Belize", "BT": "Bhutan", "BO": "Bolivia", "BA": "Bosnia and Herzegovina",
    "BR": "Brazil", "BN": "Brunei", "BG": "Bulgaria", "KH": "Cambodia", "CA": "Canada",
    "CL": "Chile", "CO": "Colombia", "CR": "Costa Rica", "HR": "Croatia", "CY": "Cyprus",
    "CZ": "Czech Republic", "DK": "Denmark", "EC": "Ecuador", "EG": "Egypt", "EE": "Estonia",
    "FI": "Finland", "FR": "France", "GE": "Georgia", "DE": "Germany", "GH": "Ghana",
    "GR": "Greece", "GL": "Greenland", "HK": "Hong Kong", "HU": "Hungary", "IS": "Iceland",
    "IN": "India", "ID": "Indonesia", "IE": "Ireland", "IM": "Isle of Man", "IL": "Israel",
    "IT": "Italy", "JP": "Japan", "KZ": "Kazakhstan", "LA": "Laos", "LV": "Latvia",
    "LI": "Liechtenstein", "LT": "Lithuania", "LU": "Luxembourg", "MO": "Macau", "MY": "Malaysia",
    "MT": "Malta", "MA": "Marocco", "MX": "Mexico", "MD": "Moldova", "MC": "Monaco",
    "MN": "Mongolia", "ME": "Montenegro", "MM": "Myanmar", "NP": "Nepal", "NL": "Netherlands",
    "NZ": "New Zealand", "NG": "Nigeria", "MK": "North Macedonia", "NO": "Norway", "PK": "Pakistan",
    "PA": "Panama", "PY": "Paraguay", "PE": "Peru", "PH": "Philippines", "PL": "Poland",
    "PT": "Portugal", "PR": "Puerto Rico", "RO": "Romania", "SA": "Saudi Arabia", "RS": "Serbia",
    "SG": "Singapore", "SK": "Slovakia", "SI": "Slovenia", "ZA": "South Africa", "KR": "South Korea",
    "ES": "Spain", "LK": "Sri Lanka", "SE": "Sweden", "CH": "Switzerland", "TW": "Taiwan",
    "TH": "Thailand", "TR": "Turkey", "UA": "Ukraine", "AE": "United Arab Emirates",
    "GB": "United Kingdom", "US": "United States", "UY": "Uruguay", "UZ": "Uzbekistan",
    "VE": "Venezuela", "VN": "Vietnam",
}


def _fold(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return " ".join(s.casefold().split())


def canonical(name: str | None, known: set[str] | frozenset[str] = frozenset()) -> str | None:
    """Map a reported country (name or ISO2 code) to the servers.json spelling."""
    if not name:
        return None
    raw = name.strip()
    if len(raw) == 2 and raw.isalpha() and raw.upper() in ISO2:
        return ISO2[raw.upper()]
    folded = _fold(raw)
    for k in known:
        if _fold(k) == folded:
            return k
    for v in ISO2.values():
        if _fold(v) == folded:
            return v
    if folded in ALIASES:
        return ALIASES[folded]
    return raw


def retroloc_country(retroloc: str | None, known: set[str] | frozenset[str]) -> str | None:
    """Physical country from a Surfshark retroloc like "Germany Frankfurt" or "Korea".

    Picks the longest known country name (or alias) that the retroloc starts with.
    """
    if not retroloc:
        return None
    folded = _fold(retroloc)
    candidates: dict[str, str] = {_fold(k): k for k in known}
    candidates.update({k: v for k, v in ALIASES.items() if len(k) > 3})
    best: str | None = None
    best_len = 0
    for key, value in candidates.items():
        if (folded == key or folded.startswith(key + " ")) and len(key) > best_len:
            best, best_len = value, len(key)
    return best


CODE_BY_NAME: dict[str, str] = {v: k for k, v in ISO2.items()}


def iso_code(name: str | None) -> str | None:
    """Lower-case ISO 3166-1 alpha-2 code for a servers.json country name (for flag images)."""
    if not name:
        return None
    code = CODE_BY_NAME.get(name)
    return code.lower() if code else None
