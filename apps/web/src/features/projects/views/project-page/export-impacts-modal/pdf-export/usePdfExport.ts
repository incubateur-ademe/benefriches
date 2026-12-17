import { useEffect } from "react";
import type { ReportImpactsExportedRequestDto } from "shared";

import { useAppDispatch } from "@/app/hooks/store.hooks";
import { impactsExportDownloaded } from "@/features/analytics/core/analyticsEvents";
import { eventTracked } from "@/features/analytics/core/eventTracked.action";
import { fetchProjectFeatures } from "@/features/projects/application/project-features/projectFeatures.actions";
import { impactsExported } from "@/features/projects/application/project-impacts/actions/impactsExported.action";
import { fetchSiteFeatures } from "@/features/sites/core/fetchSiteFeatures.action";

// What both PDF documents need: the project and site features fetched, and a callback that
// reports the download. Matomo counts PDF downloads whatever the document; the API records which one.
export const usePdfExport = (projectId: string, siteId: string) => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    void dispatch(fetchProjectFeatures({ projectId }));
    void dispatch(fetchSiteFeatures({ siteId }));
  }, [dispatch, projectId, siteId]);

  return {
    reportDownloaded: (exportedDocument: ReportImpactsExportedRequestDto) => {
      void dispatch(eventTracked(impactsExportDownloaded("pdf")));
      void dispatch(impactsExported({ projectId, ...exportedDocument }));
    },
  };
};
