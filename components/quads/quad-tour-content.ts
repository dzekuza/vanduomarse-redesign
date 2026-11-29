import photoManifest from "@/public/quads/ciongo/manifest.json";

/**
 * Photos of the tours (shot with Ciongo, in public/quads/marse). The routes, gear and prices are database rows
 * (`quad_tour_routes`, `quad_tour_accessories`), never constants (ADR-0053).
 */
export const QUAD_TOUR_GALLERY = [
  { src: "/quads/marse/forest-mud-pair.webp", alt: "Du keturračiai brenda per purvą miške" },
  { src: "/quads/marse/riders-cabins-chat.webp", alt: "Dvi vairuotojos ant keturračių kalbasi prie namelių" },
  { src: "/quads/marse/forest-trail-group.webp", alt: "Grupė keturračiais važiuoja rudeniniu miško taku" },
  { src: "/quads/marse/field-dust-pair.webp", alt: "Du keturračiai kelia žemes rudeninėje pievoje" },
  { src: "/quads/marse/forest-road-pair.webp", alt: "Du keturračiai su Ciongo instruktoriais miško žvyrkelyje" },
  { src: "/quads/marse/group-lineup.webp", alt: "Grupė prie keturračių eilės prie vandens" },
  { src: "/quads/marse/mud-crossing.webp", alt: "Keturratis kerta purviną miško provėžą" },
  { src: "/quads/marse/lake-drift.webp", alt: "Keturratis sukasi pievoje prie vandens ir namelių" },
  { src: "/quads/marse/field-drift.webp", alt: "Loncin keturratis pievoje taško žemes" },
  { src: "/quads/marse/fleet-walk.webp", alt: "Dalyviai eina prie keturračių eilės prieš turą" },
  { src: "/quads/marse/forest-clearing.webp", alt: "Keturratis išvažiuoja į saulėtą miško aikštelę" },
  { src: "/quads/marse/field-splash.webp", alt: "Vairuotojas mėlyna striuke pievoje taško žemes" },
  { src: "/quads/marse/riders-start.webp", alt: "Dvi vairuotojos ant keturračių prie vandens prieš turą" },
  { src: "/quads/marse/fleet-row.webp", alt: "Keturračių eilė pievoje įjungtais žibintais" },
  { src: "/quads/marse/dust-headlights.webp", alt: "Keturratis įjungtais žibintais kelia dulkes miške" },
  { src: "/quads/marse/rider-cabins.webp", alt: "Vairuotojas ant keturračio prie namelių" },
  { src: "/quads/marse/instructor-back.webp", alt: "Ciongo instruktorius ant keturračio miško kelyje" },
  { src: "/quads/marse/quads-cabins-field.webp", alt: "Keturračiai pievoje, fone nameliai prie vandens" },
  { src: "/quads/marse/forest-charge.webp", alt: "Keturratis veržiasi miško takeliu pro šakas" },
  { src: "/quads/marse/field-pair-riders.webp", alt: "Du keturračiai su vairuotojomis pievoje prie parko" },
  { src: "/quads/marse/instructor-check.webp", alt: "Vairuotoja šalmu atsisuka į Ciongo instruktorių miške" },
  { src: "/quads/marse/meadow-ride.webp", alt: "Keturratis važiuoja pieva, fone nameliai" },
  { src: "/quads/marse/forest-climb.webp", alt: "Keturratis kopia per šaknis miško keliuku" },
  { src: "/quads/marse/quad-meadow.webp", alt: "Keturratis su šalmu ant sėdynės pievoje prie namelių" },
  { src: "/quads/marse/rider-helmet.webp", alt: "Vairuotojas šalmu prieš keturračių turą" },
  { src: "/quads/marse/rear-splash.webp", alt: "Keturračio ratai taško purvą miške" },
  { src: "/quads/marse/park-aerial.webp", alt: "Vanduo Marse vandens telkinys, pieva ir nameliai iš viršaus" },
];

export const QUAD_TOUR_SOURCE = photoManifest.sourcePage;
