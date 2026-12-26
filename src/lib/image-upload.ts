/** Image upload rules shared by the admin forms and the server. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_MB = 10;
export const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024;

/**
 * Images travel and are stored in pieces of this size. Vercel rejects request bodies over 4.5 MB and
 * TiDB rejects rows over 6 MB by default, so a whole image does not fit in either.
 */
export const IMAGE_CHUNK_BYTES = 2 * 1024 * 1024;
