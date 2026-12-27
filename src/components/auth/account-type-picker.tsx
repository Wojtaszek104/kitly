import { ChoiceGroup } from "@/components/ui/choice-group";

export type AccountType = "creator" | "company";

export function AccountTypePicker({ value, onChange }: { value: AccountType; onChange: (v: AccountType) => void }) {
  return (
    <ChoiceGroup
      label="Zakładam konto jako"
      name="account"
      value={value}
      onChange={onChange}
      options={[
        { id: "creator", label: "Twórca", hint: "Profil, cennik i wiadomości od marek" },
        { id: "company", label: "Firma lub agencja", hint: "Współprace z twórcami i ich wyniki" },
      ]}
    />
  );
}
