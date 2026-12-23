import "server-only";
import { COMMUNITY_PHOTO_COLUMNS, toCommunityPhoto, toWallSpot, type CommunityPhoto, type WallSpot } from "@/lib/community-wall";
import { supabaseEnv } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";

export interface CommunityWallData {
  photos: CommunityPhoto[];
  /** Spots of photos still waiting for approval. */
  held: WallSpot[];
}

/** Approved photos and the spots already taken. Empty when the read fails, so the page still renders. */
export async function getCommunityWall(): Promise<CommunityWallData> {
  try {
    const supabase = createPublicClient();
    const [photos, held] = await Promise.all([
      supabase.from("community_photos").select(COMMUNITY_PHOTO_COLUMNS).not("approved_at", "is", null).order("created_at"),
      supabase.rpc("community_wall_held"),
    ]);
    if (photos.error || held.error) console.error("Community wall:", (photos.error ?? held.error)?.message);
    return { photos: (photos.data ?? []).map((r) => toCommunityPhoto(r, supabaseEnv().url)), held: (held.data ?? []).map(toWallSpot) };
  } catch {
    return { photos: [], held: [] };
  }
}
