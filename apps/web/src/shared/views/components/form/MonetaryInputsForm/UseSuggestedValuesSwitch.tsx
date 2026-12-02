import Button from "@codegouvfr/react-dsfr/Button";
import ToggleSwitch from "@codegouvfr/react-dsfr/ToggleSwitch";
import { type ReactNode } from "react";

import DsfrA11yDialog from "../../Dialog/DsfrA11yDialog";
import SuggestedValuesModalContent, {
  type SuggestedValuesModalContentProps,
} from "./SuggestedValuesModalContent";

type Props = {
  onChange: (checked: boolean) => void;
  defaultChecked: boolean;
  badge?: ReactNode;
  modalContent?:
    | {
        type: "lazyMdx";
        files: SuggestedValuesModalContentProps["contents"];
      }
    | { type: "node"; children: ReactNode };
};

const DIALOG_ID = "suggested-values-modal-description";

export default ({ onChange, defaultChecked, modalContent, badge }: Props) => {
  return (
    <>
      <ToggleSwitch
        classes={{ root: "my-8", label: "after:top-[unset] items-center" }}
        defaultChecked={defaultChecked}
        showCheckedHint={false}
        inputTitle={`Appliquer les valeurs par défaut`}
        label={
          <div className="flex flex-col">
            Appliquer les valeurs par défaut{" "}
            <div className="md:inline-flex justify-center items-center">
              {badge && <span className="fr-badge fr-badge--sm my-0">{badge}</span>}
              {modalContent && (
                <Button
                  size="small"
                  priority="tertiary no outline"
                  nativeButtonProps={{
                    "aria-controls": DIALOG_ID,
                    "data-fr-opened": false,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                >
                  Comment sont-elles calculées ?
                </Button>
              )}
            </div>
          </div>
        }
        labelPosition="right"
        onChange={onChange}
      />
      {modalContent && (
        <DsfrA11yDialog
          dialogId={DIALOG_ID}
          title="🪄 Comment sont calculées les valeurs par défaut ?"
        >
          {modalContent.type === "node" ? (
            modalContent.children
          ) : (
            <SuggestedValuesModalContent contents={modalContent.files} />
          )}
        </DsfrA11yDialog>
      )}
    </>
  );
};
