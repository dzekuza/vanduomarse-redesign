"use client";

import { CouponList } from "./coupon-list";
import { InquiryList } from "./inquiry-list";
import { PointsList } from "./points-list";
import { ReferralCard } from "./referral-card";
import { RequestList } from "./request-list";
import { RiderPlans } from "./rider-plans";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MyCoupon, MyInquiry, MyPoints, MyRequest, MyRider, RequestKind } from "@/lib/account";

const TABS: { id: string; label: string; kinds?: readonly RequestKind[] }[] = [
  { id: "visi", label: "Visi" },
  { id: "pirtis", label: "Pirtis", kinds: ["pirtis"] },
  { id: "nakvyne", label: "Nakvynė", kinds: ["nakvyne"] },
  { id: "keturraciai", label: "Keturračiai", kinds: ["keturraciai"] },
  { id: "vandenlentes", label: "Wake" },
  { id: "pasiulymai", label: "Užklausos" },
  { id: "kuponai", label: "Kuponai" },
  { id: "taskai", label: "Taškai" },
];

/** The account's lists by category: every reservation, one category, or the calculator quotes. */
export function AccountTabs({ requests, inquiries, riders, coupons, points, referralRate }: { requests: MyRequest[]; inquiries: MyInquiry[]; riders: MyRider[]; coupons: MyCoupon[]; points: MyPoints[]; referralRate: number }) {
  const count = (id: string, kinds?: readonly RequestKind[]) =>
    id === "pasiulymai" ? inquiries.length : id === "kuponai" ? coupons.length : id === "taskai" ? points.reduce((sum, p) => sum + p.balance, 0) : id === "vandenlentes" ? riders.length : kinds ? requests.filter((r) => kinds.includes(r.kind)).length : requests.length;

  return (
    <Tabs defaultValue="visi" className="min-w-0 gap-4">
      <TabsList aria-label="Paskyros skiltys" className="scrollbar-ink flex w-full justify-start overflow-x-auto overflow-y-hidden divide-x divide-line border border-line bg-transparent p-0 group-data-horizontal/tabs:h-auto">
        {TABS.map(({ id, label, kinds }) => (
          <TabsTrigger
            key={id}
            value={id}
            className="h-full min-h-11 min-w-max flex-1 basis-0 rounded-none px-4 py-2 text-xs whitespace-nowrap text-ink data-active:bg-ink data-active:text-dust data-active:hover:text-dust"
          >
            {label} <span className="opacity-60">{count(id, kinds)}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map(({ id, kinds }) => (
        <TabsContent key={id} value={id}>
          {id === "taskai" ? (
            <div className="space-y-4">
              {referralRate > 0 ? <ReferralCard pointsPerEuro={referralRate} /> : null}
              <PointsList points={points} />
            </div>
          ) : id === "kuponai" ? (
            <CouponList coupons={coupons} />
          ) : id === "pasiulymai" ? (
            <InquiryList inquiries={inquiries} />
          ) : id === "vandenlentes" ? (
            <RiderPlans riders={riders} />
          ) : (
            <RequestList requests={kinds ? requests.filter((r) => kinds.includes(r.kind)) : requests} filtered={!!kinds} />
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}
