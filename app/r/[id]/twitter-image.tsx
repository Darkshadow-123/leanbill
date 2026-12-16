// Twitter/X card reuses the Open Graph image.
// Route-segment config must be declared literally here (Next.js cannot read re-exported config).
export { default, alt, size, contentType } from "./opengraph-image";
export const runtime = "nodejs";
