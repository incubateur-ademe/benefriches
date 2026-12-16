/* eslint-disable no-case-declarations */
import { createSelector } from "@reduxjs/toolkit";
import type { SiteNature, SiteYearlyIncome, SiteYearlyExpensePurpose } from "shared";
import {
  computeAgriculturalOperationYearlyExpenses,
  computeAgriculturalOperationYearlyIncomes,
  computeEstimatedPropertyTaxesAmount,
  computeFricheDefaultYearlyExpenses,
  typedFromEntries,
} from "shared";

import type { RootState } from "@/app/store/store";
import type { UserStructure } from "@/features/onboarding/core/user";
import { selectCurrentUserStructure } from "@/features/onboarding/core/user.reducer";

import type { createSiteFormRootSelectors } from "../../selectors/createSite.selectors";
import { siteCreationRootSelectors } from "../../selectors/createSite.selectors";
import type { Owner, Tenant } from "../../siteFoncier.types";
import {
  selectAvailableLocalAuthoritiesWithoutCurrentOwner,
  selectAvailableLocalAuthoritiesWithoutCurrentUser,
  type AvailableLocalAuthority,
} from "../../siteMunicipalityData.reducer";
import type {
  SiteManagementYearlyExpensesConfig,
  FricheSecurityYearlyExpensesConfig,
} from "./expenses.functions";
import {
  getAgriculturalOperationExpensesConfig,
  getFricheManagementExpensesConfig,
  getFricheSecurityExpensesConfig,
} from "./expenses.functions";

// ============================================================================
// Owner / Tenant / Operator ViewData Selectors
// ============================================================================

type SiteOwnerFormViewData = {
  currentUserStructure: UserStructure | undefined;
  siteNature: SiteNature | undefined;
  owner: Owner | undefined;
  localAuthoritiesList: AvailableLocalAuthority[];
};

type SiteTenantFormViewData = {
  tenant: Tenant | undefined;
  localAuthoritiesList: AvailableLocalAuthority[];
};

type SiteOperatorFormViewData = {
  siteOwner: Owner | undefined;
  localAuthoritiesList: AvailableLocalAuthority[];
  operator: Tenant | undefined;
};

type IsSiteOperatedFormViewData = {
  isSiteOperated: boolean | undefined;
  siteNature: SiteNature | undefined;
};

type SiteYearlyEstimatedExpensesValues = Record<SiteYearlyExpensePurpose, number | undefined>;
type SiteYearlyExpensesValues = Record<
  SiteYearlyExpensePurpose,
  { amount: number | undefined; bearer?: "owner" | "tenant" }
>;

type SiteYearlyExpensesViewData = {
  siteNature: SiteNature;
  hasTenant: boolean;
  currentValues: SiteYearlyExpensesValues;
  suggestions: { values: SiteYearlyExpensesValues };
  managementExpensesConfig: SiteManagementYearlyExpensesConfig;
  securityExpensesConfig: FricheSecurityYearlyExpensesConfig;
};

type YearlyIncomeFormViewData = {
  currentValues: {
    "product-sales": number | undefined;
    subsidies: number | undefined;
    other: number | undefined;
  };
  suggestedValues: {
    "product-sales": number | undefined;
    subsidies: number | undefined;
    other: number | undefined;
  };
};

/**
 * `selectAvailableLocalAuthoritiesWithoutCurrentOwner`/`WithoutCurrentUser` are NOT
 * lens-parameterised here (see the ticket-10 planning notes on `siteMunicipalityData.reducer.ts`)
 * — they stay bound to creation's singleton. Low blast radius: it only affects which local
 * authorities are excluded from the OWNER/TENANT dropdowns' "other local authorities" list, not
 * the update wizard's own hydrated owner/tenant. Flagged as a follow-up, not fixed in this
 * ticket.
 */
export const createSiteManagementSelectors = (
  rootSelectors: ReturnType<typeof createSiteFormRootSelectors>,
) => {
  const selectSiteData = rootSelectors.selectDerivedSiteData;

  const selectSiteNature = createSelector(
    selectSiteData,
    (siteData): SiteNature | undefined => siteData.nature,
  );

  const selectSiteOwner = createSelector(
    selectSiteData,
    (siteData): Owner | undefined => siteData.owner,
  );

  const selectSiteTenant = createSelector(
    selectSiteData,
    (siteData): Tenant | undefined => siteData.tenant,
  );

  const selectIsSiteOperated = createSelector(
    selectSiteData,
    (siteData): boolean | undefined => siteData.isSiteOperated,
  );

  const selectSiteOperator = createSelector(
    selectSiteData,
    (siteData): Tenant | undefined => siteData.tenant,
  );
  const selectSiteOwnerFormViewData = createSelector(
    [
      selectCurrentUserStructure,
      selectSiteNature,
      selectSiteOwner,
      selectAvailableLocalAuthoritiesWithoutCurrentUser,
    ],
    (currentUserStructure, siteNature, owner, localAuthoritiesList): SiteOwnerFormViewData => ({
      currentUserStructure,
      siteNature,
      owner,
      localAuthoritiesList,
    }),
  );

  const selectSiteTenantFormViewData = createSelector(
    [selectSiteTenant, selectAvailableLocalAuthoritiesWithoutCurrentOwner],
    (tenant, localAuthoritiesList): SiteTenantFormViewData => ({
      tenant,
      localAuthoritiesList,
    }),
  );

  const selectSiteOperatorFormViewData = createSelector(
    [selectSiteOwner, selectAvailableLocalAuthoritiesWithoutCurrentOwner, selectSiteOperator],
    (siteOwner, localAuthoritiesList, operator): SiteOperatorFormViewData => ({
      siteOwner,
      localAuthoritiesList,
      operator,
    }),
  );

  const selectIsSiteOperatedFormViewData = createSelector(
    [selectIsSiteOperated, selectSiteNature],
    (isSiteOperated, siteNature): IsSiteOperatedFormViewData => ({
      isSiteOperated,
      siteNature,
    }),
  );

  // ============================================================================
  // Expenses ViewData Selectors
  // ============================================================================

  const selectSitePopulation = createSelector(
    (state: RootState) => state.siteMunicipalityData,
    (state): number | undefined => state.population,
  );

  const selectSiteIsRural = createSelector(
    (state: RootState) => state.siteMunicipalityData,
    (state): boolean | undefined => state.isRural,
  );

  const selectEstimatedYearlyExpensesForSite = createSelector(
    [selectSiteData, selectSitePopulation, selectSiteIsRural],
    (siteData, population, isRural): SiteYearlyEstimatedExpensesValues => {
      const {
        soilsDistribution = {},
        surfaceArea,
        nature,
        agriculturalOperationActivity,
        tenant,
        isSiteOperated,
      } = siteData;

      const buildingsSurface = soilsDistribution.BUILDINGS;

      const amounts: SiteYearlyEstimatedExpensesValues = {
        maintenance: 0,
        operationsTaxes: 0,
        otherManagementCosts: 0,
        otherOperationsCosts: 0,
        security: 0,
        illegalDumpingCost: 0,
        rent: 0,
        taxes: 0,
        accidentsCost: 0,
        otherSecuringCosts: 0,
        propertyTaxes: buildingsSurface ? computeEstimatedPropertyTaxesAmount(buildingsSurface) : 0,
      };

      const shouldComputeDefaultAgriculturalAmounts =
        nature === "AGRICULTURAL_OPERATION" &&
        agriculturalOperationActivity &&
        surfaceArea &&
        isSiteOperated;

      if (nature === "FRICHE") {
        const defaultFricheAmounts = computeFricheDefaultYearlyExpenses({
          surfaceArea: surfaceArea ?? 0,
          cityPopulation: population ?? 0,
          buildingsSurface,
          isCityInRuralZone: isRural ?? false,
        });
        Object.assign(
          amounts,
          typedFromEntries(defaultFricheAmounts.map(({ purpose, amount }) => [purpose, amount])),
        );
        return amounts;
      }

      if (shouldComputeDefaultAgriculturalAmounts) {
        const agriculturalDefaultAmounts = computeAgriculturalOperationYearlyExpenses(
          agriculturalOperationActivity,
          surfaceArea,
          tenant ? "tenant" : "owner",
        );
        Object.assign(
          amounts,
          typedFromEntries(
            agriculturalDefaultAmounts.map(({ purpose, amount }) => [purpose, amount]),
          ),
        );
      }

      return amounts;
    },
  );

  const selectSiteManagementExpensesConfig = createSelector(
    [selectSiteData],
    (siteData): SiteManagementYearlyExpensesConfig => {
      const hasTenant = !!siteData.tenant;

      switch (siteData.nature) {
        case "FRICHE":
          return getFricheManagementExpensesConfig({
            hasTenant,
          });
        case "AGRICULTURAL_OPERATION":
          const isOperated = !!siteData.isSiteOperated;
          const isOperatedByOwner = isOperated && !hasTenant;
          return getAgriculturalOperationExpensesConfig({
            isOperated,
            isOperatedByOwner,
          });
        default:
          return [];
      }
    },
  );

  const selectSiteSecurityExpensesConfig = createSelector(
    [selectSiteData],
    (siteData): FricheSecurityYearlyExpensesConfig => {
      if (siteData.nature !== "FRICHE") return [];

      const hasTenant = !!siteData.tenant;
      const hasRecentAccidents = !!siteData.hasRecentAccidents;

      return getFricheSecurityExpensesConfig({
        hasTenant,
        hasRecentAccidents,
      });
    },
  );

  const selectSiteYearlyExpensesViewData = createSelector(
    [
      selectSiteData,
      selectEstimatedYearlyExpensesForSite,
      selectSiteManagementExpensesConfig,
      selectSiteSecurityExpensesConfig,
    ],
    (
      siteData,
      estimatedYearlyExpenses,
      managementExpensesConfig,
      securityExpensesConfig,
    ): SiteYearlyExpensesViewData => {
      const expensesConfig = [...managementExpensesConfig, ...securityExpensesConfig];
      return {
        siteNature: siteData.nature!,
        hasTenant: !!siteData.tenant,
        currentValues: typedFromEntries(
          expensesConfig.map((expense) => {
            const expenseInStore = siteData.yearlyExpenses.find(
              (e) => e.purpose === expense.purpose,
            );
            return [
              expense.purpose,
              {
                amount: expenseInStore?.amount ?? 0,
                bearer: expenseInStore?.bearer ?? expense.fixedBearer ?? undefined,
              },
            ];
          }),
        ),
        suggestions: {
          values: typedFromEntries(
            expensesConfig.map((expense) => [
              expense.purpose,
              {
                amount: estimatedYearlyExpenses[expense.purpose],
                bearer: expense.fixedBearer ?? undefined,
              },
            ]),
          ),
        },
        managementExpensesConfig,
        securityExpensesConfig,
      };
    },
  );

  // ============================================================================
  // Income ViewData Selectors
  // ============================================================================

  const selectEstimatedYearlyIncomesForSite = createSelector(
    selectSiteData,
    (siteData): SiteYearlyIncome[] => {
      const { surfaceArea, nature, agriculturalOperationActivity, isSiteOperated } = siteData;

      switch (nature) {
        case "AGRICULTURAL_OPERATION": {
          if (!agriculturalOperationActivity || !surfaceArea || !isSiteOperated) {
            return [];
          }

          const operationsIncomes = computeAgriculturalOperationYearlyIncomes(
            agriculturalOperationActivity,
            surfaceArea,
          );

          return operationsIncomes;
        }
        default:
          return [];
      }
    },
  );

  const selectYearlyIncomeFormViewData = createSelector(
    [selectSiteData, selectEstimatedYearlyIncomesForSite],
    (siteData, estimatedIncomeAmounts): YearlyIncomeFormViewData => ({
      currentValues: typedFromEntries(
        siteData.yearlyIncomes.map(({ source, amount }) => [source, amount]),
      ) ?? {
        "product-sales": undefined,
        subsidies: undefined,
        other: undefined,
      },
      suggestedValues: typedFromEntries(
        estimatedIncomeAmounts.map(({ source, amount }) => [source, amount]),
      ) ?? {
        "product-sales": undefined,
        subsidies: undefined,
        other: undefined,
      },
    }),
  );

  return {
    selectSiteOwnerFormViewData,
    selectSiteTenantFormViewData,
    selectSiteOperatorFormViewData,
    selectIsSiteOperatedFormViewData,
    selectSiteYearlyExpensesViewData,
    selectYearlyIncomeFormViewData,
    selectSiteIsRural,
  };
};

export const {
  selectSiteOwnerFormViewData,
  selectSiteTenantFormViewData,
  selectSiteOperatorFormViewData,
  selectIsSiteOperatedFormViewData,
  selectSiteYearlyExpensesViewData,
  selectYearlyIncomeFormViewData,
  selectSiteIsRural,
} = createSiteManagementSelectors(siteCreationRootSelectors);
