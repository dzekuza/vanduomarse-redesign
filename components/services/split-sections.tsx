"use client";

import dynamic from "next/dynamic";

// One route serves every service page, so a direct import here would send all of their booking forms to each of them.
export const CelebrationCalculator = dynamic(() => import("@/components/calculator/celebration-calculator").then((m) => m.CelebrationCalculator));
export const CelebrationSchedule = dynamic(() => import("./celebration-schedule").then((m) => m.CelebrationSchedule));
export const WakeServiceBooking = dynamic(() => import("./wake-service-booking").then((m) => m.WakeServiceBooking));
export const CiongoPackagesSection = dynamic(() => import("@/components/quads/ciongo-packages-section").then((m) => m.CiongoPackagesSection));
export const CiongoPackageBooking = dynamic(() => import("@/components/quads/ciongo-package-booking").then((m) => m.CiongoPackageBooking));
