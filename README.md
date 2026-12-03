# SeeraScan | سيرة سكان

**100% Browser-Native ATS PDF X-Ray Analyzer, Executive CV Studio & Job Keyword Matcher.**
Zero server costs, zero file uploads, serene light-first paper & ink interface, automated GitHub Pages deployment.

## Key Capabilities
- **ATS PDF X-Ray (`pdfjs-dist`)**: Renders visual page 1 side-by-side with the raw text stream extracted by ATS parsers — exposing image-only Canva/Photoshop traps, multi-column scrambling, and broken Arabic presentation glyphs.
- **Executive CV Studio**: 5 calm, ATS-safe bilingual templates (`Swiss Classic`, `Nordic Minimal`, `Executive Cobalt`, `Editorial`, `Tech Mono`) with clean vector PDF print and single-file HTML Web CV export.
- **Job Description Keyword Matcher**: Deterministic Arabic/English keyword gap scoring and one-click skill injection.
- **Zero-Backend Pro Licensing**: Verified locally via ECDSA P-256 (`crypto.subtle`) using `SS1.` signed keys generated offline in `owner-private/owner-console.html`.

## Owner Setup
1. Update `src/config/monetization.ts` with your PayPal/Payhip URLs, crypto addresses (USDT TRC20/BEP20, TON), WhatsApp number, and optional Google AdSense ID.
2. Keep `owner-private/private-key.json` strictly local (ignored via `.gitignore`).
3. Run `npm test && npm run build` locally or push to GitHub Actions to deploy automatically.
