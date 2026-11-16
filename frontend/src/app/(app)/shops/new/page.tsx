"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { TwoColumn, KeyValueList } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Feedback";
import { FormActions, FormSection } from "@/components/forms/FormLayout";
import { CheckboxChips, SelectField, TextAreaField, TextField } from "@/components/forms/Fields";
import { useApp } from "@/components/providers/AppProvider";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Example form page using the shared form components. */
export default function NewShopPage() {
  const router = useRouter();
  const { businesses, user } = useApp();
  const [days, setDays] = useState(DAYS.slice(0, 6));
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const payload = { ...data, working_days: days };
    // TODO: await fetch(`${API_URL}/shops/`, { method: "POST", body: JSON.stringify(payload), headers: {...} })
    console.log("Create shop", payload);
    router.push("/shops");
  }

  return (
    <>
      <PageHeader title="Add new shop" back={{ href: "/shops", label: "Back to shops" }} />
      <TwoColumn
        main={
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <FormSection title="Shop details">
              <TextField label="Shop ID" value="Generated on save" readOnly />
              <TextField label="Shop code" name="code" required placeholder="e.g. SM-003" />
              <SelectField label="Business" name="business" required placeholder="Select business" options={businesses.map((b) => ({ value: b.id, label: b.name }))} />
              <TextField label="Shop / branch name" name="name" required placeholder="e.g. Matara Branch" />
              <TextField label="Branch manager" name="manager" required />
              <TextField label="Contact number" name="phone" type="tel" required placeholder="07X XXX XXXX" />
              <TextField label="Email address" name="email" type="email" />
              <TextField label="City" name="city" required />
              <TextField label="Address" name="address" full />
              <TextField label="Shop opening date" name="opening_date" type="date" />
              <SelectField label="Shop status" name="status" options={["Active", "Inactive"]} />
            </FormSection>

            <FormSection title="Opening hours">
              <TextField label="Opening time" name="opening_time" type="time" defaultValue="08:00" required />
              <TextField label="Closing time" name="closing_time" type="time" defaultValue="21:00" required />
              <CheckboxChips label="Working days" options={DAYS} value={days} onChange={setDays} />
            </FormSection>

            <FormSection title="Notes">
              <TextAreaField label="Notes" name="notes" placeholder="Anything staff should know about this branch" />
            </FormSection>

            <FormActions cancelHref="/shops" submitLabel="Save shop" submitting={saving} />
          </form>
        }
        aside={
          <>
            <KeyValueList
              title="Record info"
              items={[
                { label: "Created date", value: "On save" },
                { label: "Created by", value: user.fullName },
              ]}
            />
            <Alert>Staff only see this shop once they are assigned to it in Staff › Branch assignments.</Alert>
          </>
        }
      />
    </>
  );
}
