import { PAGE_TITLE } from "@core/components/brand";
import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "@core/lib/router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@core/components/ui";
import type { ListingDraft } from "../services/drafts";
import { createDraft, updateDraft, publishDraft } from "../services/drafts";
import { CategoryStep } from "../steps/CategoryStep";
import { DetailsStep } from "../steps/DetailsStep";
import { AssetUploadStep } from "../steps/AssetUploadStep";
import { PhotosStep } from "../steps/PhotosStep";
import { PriceStep } from "../steps/PriceStep";
import { ReviewStep } from "../steps/ReviewStep";
import type { DetailsStepInput, PriceStepInput } from "../schemas";

type Step = "category" | "details" | "assets" | "photos" | "price" | "review";

const STEPS: { id: Step; label: string }[] = [
  { id: "category", label: "Categorie" },
  { id: "details", label: "Detalii" },
  { id: "assets", label: "Fișiere" },
  { id: "photos", label: "Imagini" },
  { id: "price", label: "Preț" },
  { id: "review", label: "Final" },
];

function stepFor(draftId: string | null, draft: ListingDraft | undefined): Step | null {
  if (draftId && draft) {
    if (!draft.title || !draft.description) return "details";
    if (draft.assets.length === 0) return "assets";
    if (draft.priceRon === null) return "price";
    return "review";
  }
  return draftId ? null : "category";
}

interface CreateListingWizardProps {
  draftId: string | null;
  draft?: ListingDraft;
  isDraftLoading: boolean;
  draftError: Error | null;
}

export function CreateListingWizard({ draftId, draft, isDraftLoading, draftError }: CreateListingWizardProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>(() => stepFor(draftId, draft) ?? "category");

  const [seen, setSeen] = useState({ draftId, loaded: !!draft });
  if (seen.draftId !== draftId || (!seen.loaded && draft)) {
    setSeen({ draftId, loaded: !!draft });
    const next = stepFor(draftId, draft);
    if (next) setStep(next);
  }

  const stepRef = useRef<HTMLElement>(null);
  const shownStep = useRef<Step | null>(null);
  useEffect(() => {
    if (isDraftLoading) return;
    const opened = shownStep.current === null;
    if (shownStep.current !== step && (!opened || step !== "category")) stepRef.current?.focus();
    shownStep.current = step;
  }, [step, isDraftLoading]);

  const createMutation = useMutation({
    mutationFn: createDraft,
    onSuccess: (newDraft) => {
      navigate(`/adauga-anunt/${newDraft.id}`, { replace: true });
      setStep("details");
    },
    onError: () => toast.error("Nu am putut crea schița. Încearcă din nou."),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) => updateDraft(id, payload),
    onSuccess: (saved, { id }) => queryClient.setQueryData(["listing", id], saved),
    onError: () => toast.error("Nu am putut salva modificările."),
  });

  const publishMutation = useMutation({
    mutationFn: publishDraft,
    onSuccess: (finalListing: ListingDraft) => {
      toast.success("Anunțul a fost publicat.");
      // The seller's lists, counts and weekly quota all changed.
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      navigate(`/anunturi/${finalListing.id}`);
    },
    onError: (error: Error) => {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const reason = isAxiosError<{ error?: string }>(error) ? (error.response?.data?.error ?? "") : "";
      if (status === 429) {
        toast.error("Ai atins limita de 5 anunțuri pe săptămână.");
      } else if (status === 422 && reason.includes("fișier")) {
        toast.error("Adaugă cel puțin un fișier descărcabil înainte să publici anunțul.");
        setStep("assets");
      } else {
        toast.error("Nu am putut publica anunțul. Verifică toate câmpurile.");
      }
    },
  });

  // A step is left only once its save is answered; a failed one stays open with its values.
  const saveThenGoTo = (next: Step, payload: Record<string, unknown>) => {
    if (!draftId || updateMutation.isPending) return;
    updateMutation.mutate({ id: draftId, payload }, { onSuccess: () => setStep(next) });
  };

  const handleCategorySelect = (category: string) => {
    if (draftId) saveThenGoTo("details", { category });
    else createMutation.mutate(category);
  };

  const handleDetailsNext = (data: DetailsStepInput) => {
    saveThenGoTo("assets", { title: data.title, description: data.description });
  };

  const handleAssetsNext = () => setStep("photos");

  const handlePhotosNext = () => setStep("price");

  const handlePriceNext = (data: PriceStepInput) => {
    saveThenGoTo("review", { price_ron: data.isFree ? 0 : data.priceRon });
  };

  const handlePublish = () => {
    if (!draftId) return;
    // No answer about the price is not "free": ask before the listing goes live.
    if (draft?.priceRon == null) {
      setStep("price");
      return;
    }
    publishMutation.mutate(draftId);
  };

  if (isDraftLoading) {
    return (
      <main className="mx-auto max-w-2xl py-24 text-center" aria-busy="true">
        <span className="material-symbols-outlined text-5xl text-primary motion-safe:animate-spin" aria-hidden="true">
          progress_activity
        </span>
        <span className="sr-only">Se încarcă schița…</span>
      </main>
    );
  }

  if (draftError) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 py-24 text-center">
        <h1 className={`${PAGE_TITLE} text-2xl`}>Nu am putut deschide schița.</h1>
        <button onClick={() => navigate("/adauga-anunt")} className="font-bold text-primary hover:underline">
          Începe de la capăt
        </button>
      </main>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.id === step);
  const current = STEPS[currentIdx];

  return (
    <main className="mt-8 pb-24">
      <div className="mx-auto max-w-4xl px-6">
        <h1 className="sr-only">Adaugă anunț</h1>
        <ol aria-label="Pașii anunțului" className="mb-12 flex items-center justify-between gap-1 md:gap-4 md:px-4">
          {STEPS.map((s, idx) => {
            const isCompleted = idx < currentIdx;
            const isActive = idx === currentIdx;

            return (
              <li key={s.id} aria-current={isActive ? "step" : undefined} className="flex shrink-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                    isActive
                      ? "bg-primary-fixed text-on-primary-fixed ring-1 ring-primary ring-inset"
                      : isCompleted
                        ? "bg-secondary-container text-on-secondary-container"
                        : "bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {isCompleted ? <span className="material-symbols-outlined text-sm">check</span> : idx + 1}
                </span>
                <span
                  className={`text-sm font-bold ${isActive ? "text-on-surface" : "text-on-surface-variant max-md:sr-only"}`}
                >
                  {s.label}
                  {isCompleted && <span className="sr-only">, gata</span>}
                </span>
                {idx < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="ml-2 h-[2px] w-4 bg-surface-container-highest max-md:hidden md:w-8"
                  />
                )}
              </li>
            );
          })}
        </ol>

        <section
          ref={stepRef}
          tabIndex={-1}
          aria-label={`Pasul ${currentIdx + 1} din ${STEPS.length}: ${current?.label ?? ""}`}
          className="mx-auto max-w-2xl outline-none"
        >
          {step === "category" && <CategoryStep selectedCategory={draft?.category} onSelect={handleCategorySelect} />}
          {step === "details" && (
            <DetailsStep
              initialData={{
                title: draft?.title,
                description: draft?.description,
              }}
              onNext={handleDetailsNext}
              onBack={() => setStep("category")}
              isSaving={updateMutation.isPending}
            />
          )}
          {step === "assets" && draftId && (
            <AssetUploadStep
              listingId={draftId}
              assets={draft?.assets || []}
              onAssetsChange={() =>
                void queryClient.invalidateQueries({
                  queryKey: ["listing", draftId],
                })
              }
              onNext={handleAssetsNext}
              onBack={() => setStep("details")}
            />
          )}
          {step === "photos" && draftId && (
            <PhotosStep
              listingId={draftId}
              images={draft?.images || []}
              onImagesChange={() =>
                void queryClient.invalidateQueries({
                  queryKey: ["listing", draftId],
                })
              }
              onNext={handlePhotosNext}
              onBack={() => setStep("assets")}
            />
          )}
          {step === "price" && (
            <PriceStep
              initialData={{
                priceRon: draft?.priceRon,
                isFree: draft?.priceRon === 0,
              }}
              onNext={handlePriceNext}
              onBack={() => setStep("photos")}
              isSaving={updateMutation.isPending}
            />
          )}
          {step === "review" && draft && (
            <ReviewStep
              draft={draft}
              onPublish={handlePublish}
              onBack={() => setStep("price")}
              isPublishing={publishMutation.isPending}
            />
          )}
        </section>
      </div>
    </main>
  );
}
