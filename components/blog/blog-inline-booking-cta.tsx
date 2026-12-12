import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  BOOKING_CTA_ATTRIBUTE,
  BOOKING_PATH,
  buildConfirmHref,
  findConsultation,
  type ConsultationId,
} from "@/data/consultations";

type Locale = "es" | "en" | "fr";

/**
 * Article topics that get a contextual mid-article booking callout. Each one maps to the
 * consultation that genuinely covers it in `Booking.details.*`, so the promise stays truthful.
 */
export type InlineBookingVariant = "work-visas" | "titre-de-sejour";

type VariantConfig = {
  /** Consultation the primary button books directly. */
  consultation: ConsultationId;
  /** When true, the secondary link advertises the cheapest tier as an entry price. */
  showEntryPrice: boolean;
};

const VARIANTS: Record<InlineBookingVariant, VariantConfig> = {
  "work-visas": { consultation: "work-visas", showEntryPrice: false },
  "titre-de-sejour": { consultation: "standard", showEntryPrice: true },
};

type Copy = {
  eyebrow: string;
  headline: string;
  context: string;
  /** Prefixes the consultation name on the primary button. */
  book: string;
  seeAll: string;
  /** `{price}` is replaced with the cheapest consultation price. */
  seeAllFrom: string;
};

/**
 * Localized copy lives here instead of `messages/*.json` on purpose: these strings are only
 * used by this component and keeping them local avoids churn in the shared message files.
 */
const COPY: Record<InlineBookingVariant, Record<Locale, Copy>> = {
  "work-visas": {
    es: {
      eyebrow: "Asesoría personalizada",
      headline: "¿Ya tienes una oferta de trabajo en Francia?",
      context:
        "Revisamos contigo qué visado te corresponde según tu oferta, cómo se tramita la autorización de trabajo (ANEF / DREETS) y el checklist del dossier para la embajada.",
      book: "Agendar",
      seeAll: "Ver todas las asesorías",
      seeAllFrom: "Ver todas las asesorías (desde {price} €)",
    },
    en: {
      eyebrow: "Personalized consultation",
      headline: "Already have a job offer in France?",
      context:
        "We review which visa matches your offer, how the work authorization is filed (ANEF / DREETS), and the document checklist for the consulate.",
      book: "Book the",
      seeAll: "See all consultations",
      seeAllFrom: "See all consultations (from €{price})",
    },
    fr: {
      eyebrow: "Consultation personnalisée",
      headline: "Vous avez déjà une offre d'emploi en France ?",
      context:
        "Nous vérifions quel visa correspond à votre offre, comment déposer l'autorisation de travail (ANEF / DREETS) et la liste des pièces du dossier pour le consulat.",
      book: "Réserver la",
      seeAll: "Voir toutes les consultations",
      seeAllFrom: "Voir toutes les consultations (à partir de {price} €)",
    },
  },
  "titre-de-sejour": {
    es: {
      eyebrow: "Asesoría personalizada",
      headline: "¿Tu trámite en ANEF está atascado?",
      context:
        "Analizamos tu caso y tus opciones, revisamos la lista de documentos de tu titre de séjour y te decimos exactamente qué hacer con la attestation de prolongation.",
      book: "Agendar",
      seeAll: "Ver todas las asesorías",
      seeAllFrom: "Ver todas las asesorías (desde {price} €)",
    },
    en: {
      eyebrow: "Personalized consultation",
      headline: "Is your ANEF application stuck?",
      context:
        "We go through your case and your options, review the document list for your titre de séjour, and tell you exactly what to do about the attestation de prolongation.",
      book: "Book the",
      seeAll: "See all consultations",
      seeAllFrom: "See all consultations (from €{price})",
    },
    fr: {
      eyebrow: "Consultation personnalisée",
      headline: "Votre démarche ANEF est bloquée ?",
      context:
        "Nous analysons votre situation et vos options, passons en revue les pièces de votre titre de séjour et vous disons quoi faire avec l'attestation de prolongation.",
      book: "Réserver la",
      seeAll: "Voir toutes les consultations",
      seeAllFrom: "Voir toutes les consultations (à partir de {price} €)",
    },
  },
};

function toLocale(locale: string): Locale {
  return locale === "en" || locale === "fr" ? locale : "es";
}

/** Cheapest tier, used as the "from {price} €" cue on the secondary link. */
function entryPriceEur() {
  return findConsultation("express")?.priceEur ?? 30;
}

/**
 * Contextual mid-article booking callout. The primary button points straight at the
 * confirmation step of one consultation, so the existing GA4 delegated listener in
 * `components/google-analytics.tsx` records it as `agenda_select_service`; the secondary link
 * lands on `/agenda/` and is recorded as `agenda_cta_click`.
 */
export async function BlogInlineBookingCTA({
  locale,
  variant,
}: {
  locale: string;
  variant: InlineBookingVariant;
}) {
  const lang = toLocale(locale);
  const { consultation, showEntryPrice } = VARIANTS[variant];
  const copy = COPY[variant][lang];
  const t = await getTranslations({ locale, namespace: "Booking" });

  const consultationName = t(`consultations.${consultation}`);
  const priceEur = findConsultation(consultation)?.priceEur;
  const primaryLabel = `${copy.book} ${consultationName}${priceEur ? ` · ${priceEur} €` : ""}`;
  const secondaryLabel = showEntryPrice
    ? copy.seeAllFrom.replace("{price}", String(entryPriceEur()))
    : copy.seeAll;

  return (
    <aside
      className="rounded-2xl border border-gray-200 border-l-4 bg-white p-5 sm:p-6"
      style={{ borderLeftColor: "#0055A4" }}
    >
      <p className="text-xs uppercase tracking-[0.2em] text-gray-500">{copy.eyebrow}</p>
      <h3 className="mt-2 text-xl sm:text-2xl font-bold leading-snug" style={{ color: "#002654" }}>
        {copy.headline}
      </h3>
      <p className="mt-3 text-base text-gray-700 leading-relaxed">{copy.context}</p>
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
        <Link
          href={buildConfirmHref(locale, consultation)}
          aria-label={primaryLabel}
          className="inline-flex items-center justify-center rounded-xl px-6 py-3 font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: "#002654" }}
          {...{ [BOOKING_CTA_ATTRIBUTE]: "" }}
        >
          {primaryLabel}
        </Link>
        <Link
          href={`/${locale}${BOOKING_PATH}/`}
          className="text-sm font-semibold underline underline-offset-4 hover:no-underline"
          style={{ color: "#0055A4" }}
        >
          {secondaryLabel}
        </Link>
      </div>
    </aside>
  );
}
