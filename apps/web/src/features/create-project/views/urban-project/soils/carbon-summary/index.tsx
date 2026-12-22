import { useEffect } from "react";

import { useAppSelector } from "@/app/hooks/store.hooks";
import SoilsCarbonStorageComparison from "@/features/create-project/views/project-form/common/soils-carbon-storage-comparison/SoilsCarbonStorageComparison";
import { useProjectForm } from "@/features/create-project/views/project-form/useProjectForm";
import BackNextButtonsGroup from "@/shared/views/components/BackNextButtons/BackNextButtons";
import CarbonStorageUnavailableNotice from "@/shared/views/components/CarbonStorageUnavailableNotice/CarbonStorageUnavailableNotice";
import LoadingSpinner from "@/shared/views/components/Spinner/LoadingSpinner";
import WizardFormLayout from "@/shared/views/layout/WizardFormLayout/WizardFormLayout";

export default function UrbanProjectSoilsCarbonStorageContainer() {
  const {
    onBack,
    onNext,
    selectSoilsCarbonStorageDifference,
    onFetchSoilsCarbonStorageDifference,
  } = useProjectForm();

  const { current, projected, loadingState } = useAppSelector(selectSoilsCarbonStorageDifference);

  useEffect(() => {
    onFetchSoilsCarbonStorageDifference();
  }, [onFetchSoilsCarbonStorageDifference]);

  if (loadingState === "error") {
    return (
      <WizardFormLayout title="Stockage du carbone par les sols après aménagement">
        <section className="bg-warning-ultralight dark:bg-warning-ultradark p-6 rounded-lg mb-4">
          <span
            aria-hidden="true"
            className="fr-icon--lg fr-icon-error-warning-line dark:before:text-warning-ultralight before:text-warning-ultradark flex mb-4"
          ></span>
          <p className="text-xl font-black">Bénéfriches n'a pas pu effectuer le calcul...</p>
          Des données nécessaires au calcul de stockage du carbone sont manquantes&nbsp;:
          <ol>
            <li>Veuillez remplir la répartition des espaces si ce n'est pas fait.</li>
          </ol>
        </section>
        <BackNextButtonsGroup onBack={onBack} onNext={onNext} />
      </WizardFormLayout>
    );
  }

  if (loadingState === "unavailable") {
    return (
      <WizardFormLayout title="Stockage du carbone par les sols après aménagement">
        <CarbonStorageUnavailableNotice />
        <BackNextButtonsGroup onBack={onBack} onNext={onNext} />
      </WizardFormLayout>
    );
  }

  if (loadingState === "loading") {
    return (
      <>
        <h2>Stockage du carbone par les sols après aménagement</h2>
        <LoadingSpinner />
      </>
    );
  }

  if (loadingState === "success") {
    return (
      <SoilsCarbonStorageComparison
        onNext={onNext}
        onBack={onBack}
        currentCarbonStorage={current!}
        projectedCarbonStorage={projected!}
      />
    );
  }
}
