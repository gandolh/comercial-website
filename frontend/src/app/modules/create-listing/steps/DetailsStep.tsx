import { PAGE_TITLE } from "@core/components/brand";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@core/components/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { detailsStepSchema, type DetailsStepInput } from "../schemas";

interface DetailsStepProps {
  initialData?: Partial<DetailsStepInput>;
  onNext: (data: DetailsStepInput) => void;
  onBack?: () => void;
  hideFooter?: boolean;
  submitLabel?: string;
  isSaving?: boolean;
}

export function DetailsStep({
  initialData,
  onNext,
  onBack,
  hideFooter = false,
  submitLabel,
  isSaving = false,
}: DetailsStepProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<DetailsStepInput>({
    resolver: zodResolver(detailsStepSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
    },
  });

  const title = useWatch({ control, name: "title" });
  const description = useWatch({ control, name: "description" });

  return (
    <form onSubmit={(e) => void handleSubmit(onNext)(e)} className="space-y-8 duration-500">
      <div className="space-y-2 text-center">
        <h2 className={`${PAGE_TITLE} text-2xl`}>Spune-ne mai multe</h2>
        <p className="text-on-surface-variant">Un titlu clar și o descriere detaliată te ajută să vinzi mai repede.</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <label htmlFor="title" className="block px-1 text-sm font-bold">
            Titlu anunț*
          </label>
          <div className="relative">
            <input
              {...register("title")}
              id="title"
              type="text"
              aria-invalid={errors.title ? true : undefined}
              aria-describedby={errors.title ? "title-error" : undefined}
              placeholder="Ex: iPhone 13 Pro 128GB Stare Perfectă"
              className={`w-full rounded-control bg-surface-container-low px-3.5 py-3 text-body ring-1 ring-outline outline-none ring-inset ${
                errors.title ? "ring-2 ring-error" : "focus:ring-2 focus:ring-primary"
              }`}
            />
            <span
              className={`absolute right-4 bottom-4 text-xs ${
                title.length > 200 ? "text-error" : "text-on-surface-variant"
              }`}
            >
              {title.length}/200
            </span>
          </div>
          {errors.title && (
            <p id="title-error" role="alert" className="px-1 text-xs text-error">
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="block px-1 text-sm font-bold">
            Descriere*
          </label>
          <div className="relative">
            <textarea
              {...register("description")}
              id="description"
              rows={6}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? "description-error" : undefined}
              placeholder="Descrie produsul tău în detaliu. Menționează starea, defectele (dacă există) și de ce îl vinzi."
              className={`w-full resize-none rounded-control bg-surface-container-low px-3.5 py-3 text-body ring-1 ring-outline outline-none ring-inset ${
                errors.description ? "ring-2 ring-error" : "focus:ring-2 focus:ring-primary"
              }`}
            />
            <span
              className={`absolute right-4 bottom-4 text-xs ${
                description.length > 5000 ? "text-error" : "text-on-surface-variant"
              }`}
            >
              {description.length}/5000
            </span>
          </div>
          {errors.description && (
            <p id="description-error" role="alert" className="px-1 text-xs text-error">
              {errors.description.message}
            </p>
          )}
        </div>
      </div>

      {!hideFooter && (
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={onBack}
            disabled={isSaving}
            className="flex-1 rounded-control border border-outline px-5 py-3 font-semibold transition-colors hover:bg-surface-container-low disabled:opacity-50"
          >
            Înapoi
          </button>
          <Button type="submit" size="lg" loading={isSaving} className="flex-[2]">
            {submitLabel || "Continuă"}
          </Button>
        </div>
      )}

      {hideFooter && (
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            className="rounded-control bg-action-fill px-8 py-4 font-bold text-on-action-fill transition-all hover:bg-action-fill-hover"
          >
            {submitLabel || "Salvează"}
          </button>
        </div>
      )}
    </form>
  );
}
