import { PAGE_TITLE } from "@core/components/brand";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Switch } from "@core/components/ui";
import { locationPriceStepSchema, type LocationPriceInput } from "../schemas";

interface LocationPriceStepProps {
  initialData?: Partial<LocationPriceInput>;
  onNext: (data: LocationPriceInput) => void;
  onBack?: () => void;
  hideFooter?: boolean;
  submitLabel?: string;
}

export function LocationPriceStep({
  initialData,
  onNext,
  onBack,
  hideFooter = false,
  submitLabel,
}: LocationPriceStepProps) {
  const {
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<LocationPriceInput>({
    resolver: zodResolver(locationPriceStepSchema),
    defaultValues: {
      priceRon: initialData?.priceRon ?? null,
      isFree: initialData?.isFree ?? false,
    },
  });

  const isFree = useWatch({ control, name: "isFree" });

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value === "" ? null : parseInt(e.target.value, 10);
    setValue("priceRon", value);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(onNext)(e)} className="space-y-8 duration-500">
      <div className="space-y-2 text-center">
        <h2 className={`${PAGE_TITLE} text-2xl`}>Stabilește prețul</h2>
        <p className="text-on-surface-variant">Cât costă produsul tău digital?</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="priceRon" className="block px-1 text-sm font-bold">
              Preț (RON)
            </label>
            <div className="relative">
              <input
                id="priceRon"
                type="number"
                inputMode="numeric"
                aria-invalid={errors.priceRon ? true : undefined}
                aria-describedby={errors.priceRon ? "priceRon-error" : undefined}
                disabled={isFree}
                placeholder="Ex: 150"
                defaultValue={initialData?.priceRon ?? ""}
                onChange={handlePriceChange}
                className={`w-full rounded-control bg-surface-container-low px-3.5 py-3 text-body ring-1 ring-outline outline-none ring-inset ${
                  errors.priceRon ? "ring-2 ring-error" : "focus:ring-2 focus:ring-primary"
                } ${isFree ? "opacity-50 grayscale" : ""}`}
              />
              <span className="absolute top-1/2 right-5 -translate-y-1/2 font-bold text-on-surface-variant">RON</span>
            </div>
            {errors.priceRon && (
              <p id="priceRon-error" role="alert" className="px-1 text-xs text-error">
                {errors.priceRon.message}
              </p>
            )}
          </div>

          <div className="px-1">
            <Switch
              label={<span className="text-sm font-medium text-on-surface">Oferit gratuit</span>}
              checked={isFree}
              onCheckedChange={(checked) => setValue("isFree", checked, { shouldDirty: true })}
            />
          </div>
        </div>
      </div>

      {!hideFooter && (
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={onBack}
            className="flex-1 rounded-control border border-outline px-5 py-3 font-semibold transition-colors hover:bg-surface-container-low"
          >
            Înapoi
          </button>
          <button
            type="submit"
            className="flex-[2] rounded-control bg-action-fill px-8 py-4 font-bold text-on-action-fill transition-all hover:bg-action-fill-hover"
          >
            {submitLabel || "Continuă"}
          </button>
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
