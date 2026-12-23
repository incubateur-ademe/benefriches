import REFERENCE_DATA from "./values";

export type ExternalReferenceData = typeof REFERENCE_DATA;
export type ReferenceDataKey = keyof typeof REFERENCE_DATA;

export { REFERENCE_DATA };
