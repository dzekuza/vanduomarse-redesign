"use client";

import {
  createContext,
  Suspense,
  use,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { TrackViewItem } from "@/components/analytics/track-view-item";
import { ScheduleRequestContext, type ScheduleRequest, useScheduleRequest } from "@/components/services/schedule-request";
import { Skeleton } from "@/components/ui/skeleton";
import type { Customer } from "@/lib/customer-types";
import type {
  AvailabilityResponse,
  LiveActivity,
} from "@/lib/data/availability-response";
import type { ReservationData } from "@/lib/reservation";

// Each page shows one activity, so only that activity's booking code is loaded.
const ReservationFlow = dynamic(() => import("@/components/reservation/reservation-flow").then((m) => m.ReservationFlow));
const QuadSchedule = dynamic(() => import("@/components/services/quad-schedule").then((m) => m.QuadSchedule));
const SaunaServiceSchedule = dynamic(() => import("@/components/services/sauna-service-schedule").then((m) => m.SaunaServiceSchedule));
const StayServiceSchedule = dynamic(() => import("@/components/services/stay-service-schedule").then((m) => m.StayServiceSchedule));

/**
 * Service pages are cached (ISR) with the availability they were built with. This provider starts from that
 * snapshot and swaps in the live availability and the signed-in customer from /api/availability as soon as the
 * page loads (and again when the tab comes back to the front), so nobody books from a stale calendar.
 */
interface Live {
  data: ReservationData;
  customer: Customer | null;
}

const LiveContext = createContext<Live | null>(null);


function useLive(): Live {
  const live = use(LiveContext);
  if (!live)
    throw new Error(
      "LiveBooking and LiveSchedule must sit inside LiveActivityProvider.",
    );
  return live;
}

/** The live reservation data (the cached snapshot until /api/availability answers). */
export function useLiveData(): ReservationData {
  return useLive().data;
}

/** The live data when inside `LiveActivityProvider` (service pages), null elsewhere (/rezervacija passes its own). */
export function useOptionalLiveData(): ReservationData | null {
  return use(LiveContext)?.data ?? null;
}

function merge(
  initial: ReservationData,
  response: AvailabilityResponse,
): ReservationData {
  if (response.activity === "pirtis")
    return { ...initial, sauna: response.data };
  if (response.activity === "nakvyne")
    return { ...initial, cabin: response.data };
  return { ...initial, quads: response.data };
}

export function LiveActivityProvider({
  activity,
  initial,
  children,
}: {
  activity: LiveActivity;
  initial: ReservationData;
  children: ReactNode;
}) {
  const [live, setLive] = useState<Live>({ data: initial, customer: null });
  const [request, setRequest] = useState<ScheduleRequest | null>(null);
  const scheduleRequest = useMemo(() => ({
    request,
    requestDay: (day: string, venueId?: string) => setRequest((current) => ({ day, venueId, nonce: (current?.nonce ?? 0) + 1 })),
    requestVenue: (venueId?: string) => setRequest((current) => ({ venueId, nonce: (current?.nonce ?? 0) + 1 })),
    requestMode: (mode: "session" | "private") => setRequest((current) => ({ mode, nonce: (current?.nonce ?? 0) + 1 })),
  }), [request]);

  useEffect(() => {
    let controller: AbortController | null = null;
    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch(`/api/availability?activity=${activity}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const body = (await res.json()) as AvailabilityResponse;
        setLive({ data: merge(initial, body), customer: body.customer });
      } catch {
        // Offline or aborted: the page keeps the snapshot it has.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [activity, initial]);

  return (
    <LiveContext value={live}>
      <ScheduleRequestContext value={scheduleRequest}>{children}</ScheduleRequestContext>
    </LiveContext>
  );
}

function BookingFlow({
  activity,
  payments,
}: {
  activity: LiveActivity;
  payments: boolean;
}) {
  const { data, customer } = useLive();
  const { request } = useScheduleRequest();
  const eventId = useSearchParams().get("seansas");
  const session = activity === "pirtis" ? data.sauna.events.find(({ key }) => key === eventId) : undefined;
  // A day picked in the private-hire calendar, or a sauna card's "Rezervuoti …", reopens the form on private hire (and that day / sauna).
  const picked = activity === "pirtis" ? request : null;
  return (
    <>
      {/* A visitor arriving on a sauna session's own link (the events list or an ad) viewed that session. */}
      {session ? <TrackViewItem kind="sauna_session" itemName={session.title} value={session.pricePerPerson} /> : null}
      <ReservationFlow
        key={picked?.nonce ?? "page"}
        activity={activity}
        header={null}
        data={data}
        initialDay={picked?.day ?? session?.date}
        initialSaunaMode={picked ? picked.mode ?? "private" : undefined}
        initialSaunaVenue={picked?.venueId}
        payments={payments}
        initialCustomer={customer}
      />
    </>
  );
}

/** The activity's booking form. `?seansas=` is read in the browser, so the surrounding page stays cacheable. */
export function LiveBooking({
  activity,
  payments,
}: {
  activity: LiveActivity;
  payments: boolean;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-none" />}>
      <BookingFlow activity={activity} payments={payments} />
    </Suspense>
  );
}

function SaunaSchedule() {
  const { data } = useLive();
  const eventId = useSearchParams().get("seansas");
  return (
    <SaunaServiceSchedule
      data={data.sauna}
      initialDay={data.sauna.events.find(({ key }) => key === eventId)?.date}
    />
  );
}

/** The activity's availability calendar. */
export function LiveSchedule({ activity }: { activity: LiveActivity }) {
  const { data } = useLive();
  if (activity === "keturraciai") return <QuadSchedule data={data.quads} />;
  if (activity === "nakvyne") return <StayServiceSchedule data={data.cabin} />;
  return (
    <Suspense fallback={<SaunaServiceSchedule data={data.sauna} />}>
      <SaunaSchedule />
    </Suspense>
  );
}
