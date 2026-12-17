import { Text, View } from "@react-pdf/renderer";
import {
  formatNumberFr,
  JOBS_RATIO_PER_BUILDING_USAGE_SQUARE_METER,
  JOBS_RATIO_PER_BUILDING_USAGE,
  type BuildingsUseDistribution,
  typedObjectKeys,
} from "shared";

import { getLabelForBuildingsUse } from "@/shared/core/urbanProject";

import { formatNumberPdf } from "../../pdf-impacts-export/pdf-export/format";
import { pdfComponents } from "../../project-development-score/details-modals/export/mdxComponents";

const PdfValue = (p: { ratio: number; unit: string }) => (
  <>
    <View style={{ fontWeight: "bold" }}>
      <Text>{formatNumberPdf(p.ratio)} </Text>
    </View>
    <View style={{ fontSize: 10 }}>
      <Text>{p.unit}</Text>
    </View>
  </>
);
const AppValue = (p: { ratio: number; unit: string }) => (
  <>
    <span className="font-bold">{formatNumberFr(p.ratio)} </span>
    <span className="text-xs">{p.unit}</span>
  </>
);

export default (props: {
  value: "urban_jobs";
  isPdf: boolean;
  projectDevelopmentPlan:
    | {
        type: "PHOTOVOLTAIC_POWER_PLANT";
        installationElectricalPowerKWc: number;
        installationSurfaceArea: number;
      }
    | {
        type: "URBAN_PROJECT";
        buildingsFloorAreaDistribution: BuildingsUseDistribution;
      };
}) => {
  if (props.value === "urban_jobs" && props.projectDevelopmentPlan.type === "URBAN_PROJECT") {
    const uses = typedObjectKeys(props.projectDevelopmentPlan.buildingsFloorAreaDistribution);
    const perSquareMeters = uses.reduce<{ use: keyof BuildingsUseDistribution; ratio: number }[]>(
      (result, use) =>
        JOBS_RATIO_PER_BUILDING_USAGE_SQUARE_METER[use]
          ? result.concat([{ use, ratio: JOBS_RATIO_PER_BUILDING_USAGE_SQUARE_METER[use] }])
          : result,
      [],
    );
    const perBuildingUse = uses.reduce<{ use: keyof BuildingsUseDistribution; ratio: number }[]>(
      (result, use) =>
        JOBS_RATIO_PER_BUILDING_USAGE[use]
          ? result.concat([{ use, ratio: JOBS_RATIO_PER_BUILDING_USAGE[use] }])
          : result,
      [],
    );

    const { Ul, Li, Span, Value } = props.isPdf
      ? {
          Ul: pdfComponents.ul,
          Li: pdfComponents.li,
          Span: View,
          Value: PdfValue,
        }
      : {
          Ul: "ul",
          Li: "li",
          Span: "span",
          Value: AppValue,
        };

    return (
      <>
        {perSquareMeters.length > 0 && (
          <>
            <Span>Nombre d'emplois mobilisés par m² de surface d'usage</Span>
            <Ul>
              {perSquareMeters.map(({ use, ratio }) => (
                <Li key={use}>
                  {getLabelForBuildingsUse(use)} :{" "}
                  <Value
                    ratio={ratio}
                    unit={`m² par employé (soit ${Math.round((1 / ratio) * 1000) / 1000} employés / m²)`}
                  />
                </Li>
              ))}
            </Ul>
          </>
        )}
        {perBuildingUse.length > 0 && (
          <>
            <Span>Nombre d'emplois mobilisés par type d'établissement</Span>
            <Ul>
              {perBuildingUse.map(({ use, ratio }) => (
                <Li key={use}>
                  {getLabelForBuildingsUse(use)} :{" "}
                  <Value ratio={ratio} unit="employés par établissement²" />
                </Li>
              ))}
            </Ul>
          </>
        )}
      </>
    );
  }

  return null;
};
