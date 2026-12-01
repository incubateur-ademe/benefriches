import type { SiteNature } from "shared";

import { useAppDispatch, useAppSelector } from "@/app/hooks/store.hooks";
import { demoSiteDisclaimerHidden } from "@/features/analytics/core/analyticsEvents";
import { eventTracked } from "@/features/analytics/core/eventTracked.action";
import { appSettingUpdated, selectAppSettings } from "@/features/app-settings/core/appSettings";
import Disclaimer from "@/shared/views/components/Disclaimer/Disclaimer";

type Props = {
  siteNature: SiteNature;
};

export default function DemoSiteDisclaimer({ siteNature }: Props) {
  const dispatch = useAppDispatch();
  const { displayDemoSiteDisclaimer } = useAppSelector(selectAppSettings);

  const onDismiss = () => {
    void dispatch(eventTracked(demoSiteDisclaimerHidden()));
    dispatch(appSettingUpdated({ field: "displayDemoSiteDisclaimer", value: false }));
  };

  if (!displayDemoSiteDisclaimer) return null;

  const siteTypeLabel = siteNature === "FRICHE" ? "friche" : "site";

  const title = `Comment ont été affectées les caractéristiques de ${siteNature === "FRICHE" ? "ma friche" : "mon site"} ?`;

  return (
    <Disclaimer title={title} onDismiss={onDismiss}>
      Bénéfriches a <strong>automatiquement complété les caractéristiques manquantes</strong>{" "}
      (typologie des sols, bâtiments, gestion et sécurisation de la friche, etc.) Bénéfriches se
      base pour cela sur les valeurs représentatives pour ce type de {siteTypeLabel} sur la{" "}
      <strong>localisation géographique</strong> que vous avez renseigné.
    </Disclaimer>
  );
}
