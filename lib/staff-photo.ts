/** Profile photos of staff (and so of pirtininkai), in a public bucket under random names. */
export const STAFF_PHOTO_BUCKET = "staff-photos";

export const staffPhotoUrl = (supabaseUrl: string, path: string) => `${supabaseUrl}/storage/v1/object/public/${STAFF_PHOTO_BUCKET}/${encodeURIComponent(path)}`;

/** Adds the public `photoUrl` to a record that stores a `photoPath`. */
export function withPhotoUrl<T extends { photoPath?: string }>(item: T, supabaseUrl: string): T & { photoUrl?: string } {
  return item.photoPath ? { ...item, photoUrl: staffPhotoUrl(supabaseUrl, item.photoPath) } : item;
}
