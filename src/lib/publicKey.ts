/**
 * Public ECDSA P-256 Verification Key (JWK).
 * Safe to publish openly on GitHub Pages — it can only verify signatures, never forge keys.
 * The matching private key lives strictly locally in owner-private/private-key.json (gitignored).
 */
export const LICENSE_PUBLIC_JWK: JsonWebKey = {
  "key_ops": [
    "verify"
  ],
  "ext": true,
  "kty": "EC",
  "x": "4XBKCmZtj9_vlER93qm4x-pSmMT-SJS1s9FngteVHCo",
  "y": "47D3L0bJE0DDP9xJabZ84Pc8sRlK4AAMwGIct39AMsI",
  "crv": "P-256"
};
