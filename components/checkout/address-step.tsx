"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { postalCodeRequired, type AddressFormValues } from "@/lib/checkout"
import type { HttpTypes } from "@medusajs/types"
import { Loader2 } from "lucide-react"

function buildSchema(t: (key: string) => string, phoneRequired = false) {
  const req = z.string().min(1, t("checkout.required"))
  const email = z.string().email(t("checkout.invalid-email"))
  return z
    .object({
      email,
      first_name: req,
      last_name: req,
      company: z.string().optional(),
      address_1: req,
      address_2: z.string().optional(),
      city: req,
      postal_code: z.string().optional(),
      province: z.string().optional(),
      country_code: req,
      phone: z.string().optional(),
      billing_same: z.boolean(),
      billing_first_name: z.string().optional(),
      billing_last_name: z.string().optional(),
      billing_company: z.string().optional(),
      billing_address_1: z.string().optional(),
      billing_address_2: z.string().optional(),
      billing_city: z.string().optional(),
      billing_postal_code: z.string().optional(),
      billing_province: z.string().optional(),
      billing_country_code: z.string().optional(),
      billing_phone: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      if (phoneRequired && (data.phone || "").replace(/\D/g, "").length < 8) {
        ctx.addIssue({
          code: "custom",
          message: t("checkout.payment.noqoody.phone-required"),
          path: ["phone"],
        })
      }
      if (postalCodeRequired(data.country_code) && !(data.postal_code || "").trim()) {
        ctx.addIssue({ code: "custom", message: t("checkout.required"), path: ["postal_code"] })
      }
      if (!data.billing_same) {
        const billingFields: (keyof AddressFormValues)[] = [
          "billing_first_name",
          "billing_last_name",
          "billing_address_1",
          "billing_city",
          "billing_country_code",
        ]
        for (const field of billingFields) {
          if (!data[field]) {
            ctx.addIssue({ code: "custom", message: t("checkout.required"), path: [field] })
          }
        }
        if (
          postalCodeRequired(data.billing_country_code) &&
          !(data.billing_postal_code || "").trim()
        ) {
          ctx.addIssue({
            code: "custom",
            message: t("checkout.required"),
            path: ["billing_postal_code"],
          })
        }
      }
    })
}

interface AddressStepProps {
  defaultValues: AddressFormValues
  countries: HttpTypes.StoreRegionCountry[]
  onSubmit: (values: AddressFormValues) => Promise<void>
  busy?: boolean
  phoneRequired?: boolean
}

export function AddressStep({
  defaultValues,
  countries,
  onSubmit,
  busy,
  phoneRequired = false,
}: AddressStepProps) {
  const { t } = useLanguage()
  const schema = buildSchema(t, phoneRequired)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  })

  const billingSame = watch("billing_same")
  const shippingPostalRequired = postalCodeRequired(watch("country_code"))
  const billingPostalRequired = postalCodeRequired(watch("billing_country_code"))

  // --matte-black is white and --antique-gold is dark in this theme; use antique-gold for field text.
  const fieldClass =
    "border-[var(--antique-gold)]/25 bg-white text-[var(--antique-gold)] caret-[var(--antique-gold)] placeholder:text-neutral-500 focus-visible:ring-[var(--antique-gold)]"
  const selectItemClass =
    "text-[var(--antique-gold)] focus:bg-[var(--sage-olive)]/25 focus:text-[var(--antique-gold)] data-[highlighted]:bg-[var(--sage-olive)]/25 data-[highlighted]:text-[var(--antique-gold)]"

  const field = (
    id: keyof AddressFormValues,
    label: string,
    required = false,
    type = "text",
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[var(--antique-gold)]/90">
        {label}
        {required && <span className="text-[var(--antique-gold)]"> *</span>}
      </Label>
      <Input
        id={id}
        type={type}
        autoComplete="on"
        {...register(id)}
        className={fieldClass}
      />
      {errors[id] && (
        <p className="text-xs text-[#b3261e]">{errors[id]?.message as string}</p>
      )}
    </div>
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-[var(--antique-gold)]">
          {t("checkout.contact.title")}
        </h3>
        {field("email", t("checkout.email"), true, "email")}
        <p className="text-xs text-[var(--antique-gold)]/60">{t("checkout.email.hint")}</p>
      </section>

      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-[var(--antique-gold)]">
          {t("checkout.address.title")}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("first_name", t("checkout.first-name"), true)}
          {field("last_name", t("checkout.last-name"), true)}
        </div>
        {field("company", t("checkout.company"))}
        {field("address_1", t("checkout.address1"), true)}
        {field("address_2", t("checkout.address2"))}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("city", t("checkout.city"), true)}
          {field(
            "postal_code",
            shippingPostalRequired
              ? t("checkout.postal-code")
              : t("checkout.postal-code.optional"),
            shippingPostalRequired,
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("province", t("checkout.province"))}
          <div className="space-y-1.5">
            <Label className="text-[var(--antique-gold)]/90">
              {t("checkout.country")} <span className="text-[var(--antique-gold)]">*</span>
            </Label>
            <Select
              value={watch("country_code")}
              onValueChange={(v) => setValue("country_code", v, { shouldValidate: true })}
            >
              <SelectTrigger className={fieldClass}>
                <SelectValue placeholder={t("checkout.country")} />
              </SelectTrigger>
              <SelectContent className="border-[var(--antique-gold)]/20 bg-white text-[var(--antique-gold)]">
                {countries.map((c) => (
                  <SelectItem key={c.iso_2} value={c.iso_2 || ""} className={selectItemClass}>
                    {c.display_name || c.iso_2?.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.country_code && (
              <p className="text-xs text-[#b3261e]">{errors.country_code.message}</p>
            )}
          </div>
        </div>
        {field(
          "phone",
          phoneRequired ? t("checkout.phone.noqoody") : t("checkout.phone"),
          phoneRequired,
          "tel",
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Checkbox
            id="billing_same"
            checked={billingSame}
            onCheckedChange={(v) => setValue("billing_same", Boolean(v))}
            className="border-[var(--antique-gold)]/40 data-[state=checked]:bg-[var(--antique-gold)] data-[state=checked]:text-[var(--matte-black)]"
          />
          <Label htmlFor="billing_same" className="cursor-pointer text-sm text-[var(--antique-gold)]/90">
            {t("checkout.billing-same")}
          </Label>
        </div>

        {!billingSame && (
          <div className="space-y-4 rounded-lg border border-[var(--antique-gold)]/15 p-4">
            <h3 className="font-semibold text-[var(--antique-gold)]">{t("checkout.billing.title")}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("billing_first_name", t("checkout.first-name"), true)}
              {field("billing_last_name", t("checkout.last-name"), true)}
            </div>
            {field("billing_company", t("checkout.company"))}
            {field("billing_address_1", t("checkout.address1"), true)}
            {field("billing_address_2", t("checkout.address2"))}
            <div className="grid gap-4 sm:grid-cols-2">
              {field("billing_city", t("checkout.city"), true)}
              {field(
                "billing_postal_code",
                billingPostalRequired
                  ? t("checkout.postal-code")
                  : t("checkout.postal-code.optional"),
                billingPostalRequired,
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-[var(--antique-gold)]/90">
                {t("checkout.country")} <span className="text-[var(--antique-gold)]">*</span>
              </Label>
              <Select
                value={watch("billing_country_code")}
                onValueChange={(v) => setValue("billing_country_code", v, { shouldValidate: true })}
              >
                <SelectTrigger className={fieldClass}>
                  <SelectValue placeholder={t("checkout.country")} />
                </SelectTrigger>
                <SelectContent className="border-[var(--antique-gold)]/20 bg-white text-[var(--antique-gold)]">
                  {countries.map((c) => (
                    <SelectItem key={`bill-${c.iso_2}`} value={c.iso_2 || ""} className={selectItemClass}>
                      {c.display_name || c.iso_2?.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </section>

      <Button
        type="submit"
        size="lg"
        disabled={busy}
        className="w-full bg-[var(--antique-gold)] text-[var(--matte-black)] hover:bg-[var(--antique-gold)]/90 sm:w-auto"
      >
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {t("checkout.continue-to-delivery")}
      </Button>
    </form>
  )
}
