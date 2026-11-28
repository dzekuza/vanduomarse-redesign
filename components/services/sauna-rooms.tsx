import { ServiceGallery } from "@/components/landing/service-gallery";
import { Panel } from "@/components/panel";
import type { Sauna } from "@/lib/sauna";
import { BookRoomButton } from "./book-room-button";
import { SAUNA_ROOMS, SAUNA_SHARED_SPACE, type SaunaRoomCopy } from "./sauna-rooms-content";

/**
 * "Pirtys" on /pirtis: first the shared spaces (lounge with kitchen, celebrations, massage, the water), then the two steam
 * rooms of Pirtys Marse, all as the same card (photo carousel, label, title, lead, icon list, what it suits, a link to the
 * booking panel). Rooms show their capacity from `saunas`; rooms not active in Supabase are left out.
 */
export function SaunaRooms({ saunas }: { saunas: readonly Sauna[] }) {
  const rooms = SAUNA_ROOMS.flatMap((room) => {
    const sauna = saunas.find(({ id }) => id === room.id);
    return sauna ? [{ room, maxParty: sauna.rates.maxParty }] : [];
  });

  return (
    <div className="space-y-5">
      <p className="text-sm leading-loose text-copy">
        Pirčių kompleksas Vanduo Marse parke, Žemaitkiemyje, maždaug 20 minučių nuo Kauno: erdvus priepirtis su virtuve
        šventėms ir laisvalaikiui, o šalia – dvi skirtingos pirtys, lietuviška malkinė ir panoraminė elektrinė prie vandens.
      </p>
      <div className="space-y-3">
        <RoomCard room={SAUNA_SHARED_SPACE} />
        {rooms.map(({ room, maxParty }) => <RoomCard key={room.id} room={room} maxParty={maxParty} />)}
      </div>
    </div>
  );
}

function RoomCard({ room, maxParty }: { room: SaunaRoomCopy; maxParty?: number }) {
  return (
    <Panel as="article" aria-labelledby={`pirtis-${room.id}`} className="grid gap-4 bg-foam">
      <div className="-mx-5 -mt-5">
        <ServiceGallery photos={room.photos} variant="card" label={`${room.title}: nuotraukos`} />
      </div>
      <div className="min-w-0">
        <p className="inline-block border border-line px-2 py-0.5 text-micro uppercase">{room.kicker}</p>
        <h3 id={`pirtis-${room.id}`} className="mt-2 text-item font-bold">{room.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-copy">{room.lead}{maxParty ? ` Telpa iki ${maxParty} žmonių.` : null}</p>
      </div>
      {/* What sets the space apart: an icon per point, the point in bold, its explanation under it; spacing, no rules. */}
      <ul className="space-y-4 border-t border-line pt-4">
        {room.highlights.map(({ icon: PointIcon, label, value }) => (
          <li key={label} className="flex gap-3">
            <span aria-hidden className="flex size-9 shrink-0 items-center justify-center border border-line bg-card">
              <PointIcon size={18} />
            </span>
            <span className="min-w-0 space-y-0.5">
              <span className="block text-sm font-bold">{label}</span>
              <span className="block text-xs leading-relaxed text-copy">{value}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="space-y-2 border-t border-line pt-4">
        <p className="text-sm font-bold">Tinka</p>
        <ul className="flex flex-wrap gap-2">
          {room.suits.map((suit) => <li key={suit} className="border border-line px-2 py-1 text-xs">{suit}</li>)}
        </ul>
      </div>
      <div className="border-t border-line pt-4">
        <BookRoomButton venueId={maxParty === undefined ? undefined : room.id}>{room.bookLabel}</BookRoomButton>
      </div>
    </Panel>
  );
}
