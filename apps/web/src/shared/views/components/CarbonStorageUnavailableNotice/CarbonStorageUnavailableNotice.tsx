import { Alert } from "@codegouvfr/react-dsfr/Alert";

export default function CarbonStorageUnavailableNotice() {
  return (
    <Alert
      severity="info"
      title="Données non disponibles"
      description="Bénéfriches n'a pas les données nécessaires pour calculer le stockage du carbone par les sols hors France métropolitaine. Vous pouvez poursuivre votre saisie."
      className="my-7"
    />
  );
}
