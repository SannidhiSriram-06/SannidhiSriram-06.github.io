"""Manual email-domain overrides. ALLOW beats the bundled blocklist; BLOCK adds to it. Subdomains match too."""

ALLOW = frozenset()  # e.g. {"proton.me"} if a domain on the list should be let through
BLOCK = frozenset()  # e.g. {"spam-example.com"}
