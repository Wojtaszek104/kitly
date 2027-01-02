"use client";

import { useState } from "react";
import { AccountTypePicker, type AccountType } from "@/components/auth/account-type-picker";
import { PageTitle } from "@/components/ui/heading";
import type { FirstOffer } from "@/lib/first-offer";
import { CompanyForm } from "./company-form";
import { StartForm } from "./start-form";

type Props = { nick: string; offer?: FirstOffer; initial: AccountType };

/** Ostatni moment na zmianę typu konta. Później konto jest już twórcą albo firmą. */
export function StartChoice({ nick, offer, initial }: Props) {
  const [type, setType] = useState<AccountType>(initial);
  const creator = type === "creator";

  return (
    <div className="rise flex flex-col gap-7">
      <PageTitle
        hint={creator ? "Pod tym adresem marki zobaczą Twój profil." : "Tę nazwę zobaczą twórcy w zaproszeniu."}
      >
        {creator ? "Wybierz swój link" : "Przedstaw firmę"}
      </PageTitle>
      <AccountTypePicker value={type} onChange={setType} />
      {creator ? <StartForm nick={nick} offer={offer} /> : <CompanyForm />}
    </div>
  );
}
