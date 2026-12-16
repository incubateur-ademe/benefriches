import { useContext, useEffect } from "react";

import classNames from "../../clsx";
import { SidebarCurrentStepContext } from "../SidebarLayout/SidebarCurrentStepContext";

const DEFAULT_SUMMARY_LABEL = "Récapitulatif";

type SummaryButtonProps = {
  isSelected: boolean;
  isCurrent: boolean;
  onClick: () => void;
  label?: string;
};

export default ({
  onClick,
  isSelected,
  isCurrent,
  label = DEFAULT_SUMMARY_LABEL,
}: SummaryButtonProps) => {
  const { setCurrentStepLabel } = useContext(SidebarCurrentStepContext);

  useEffect(() => {
    if (isCurrent) {
      setCurrentStepLabel(label);
    }
  }, [isCurrent, setCurrentStepLabel, label]);

  return (
    <button
      onClick={onClick}
      className={classNames(
        "flex",
        "items-center",
        "p-2",
        "before:mx-4",
        "marker:content-none",
        "ri-file-list-line ",
        "text-blue-ultradark dark:text-blue-ultralight",
        isSelected
          ? ["bg-blue-ultralight dark:bg-blue-ultradark"]
          : "text-dsfr-greyDisabled font-medium",
        "hover:bg-blue-ultralight hover:dark:bg-blue-ultradark",
        "text-left font-bold w-full py-3",
      )}
    >
      {label}
    </button>
  );
};
