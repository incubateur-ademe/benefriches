import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { Provider } from "react-redux";
import { expect, vi } from "vitest";

import { createStore } from "@/app/store/store";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import ExportImpactsModal from "./ExportModal";

// Mock PdfExportDownload since it has complex dependencies
vi.mock("./pdf-export", () => ({
  default: ({ selectedSections }: { selectedSections: Record<string, boolean> }) => (
    <span data-testid="pdf-export-download">{JSON.stringify(selectedSections)}</span>
  ),
}));

// Same for the synthesis download: it renders a react-pdf document
vi.mock("./pdf-export/synthesis", () => ({
  default: () => <span data-testid="synthesis-pdf-export-download" />,
}));

function renderWithProviders(ui: React.ReactElement) {
  const store = createStore(getTestAppDependencies());
  const Wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  return render(ui, { wrapper: Wrapper });
}

describe("ExportImpactsModal", () => {
  // DSFR dialog renders content as hidden, so we need to use { hidden: true } option
  it("should select 'Synthèse' by default on PDF document step", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });
    expect(
      screen.getByRole("radio", { name: /^Rapport détaillé/, hidden: true }),
    ).not.toBeChecked();
  });

  it("should not show section checkboxes when 'Synthèse' is selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });

    expect(screen.queryAllByRole("checkbox", { hidden: true })).toHaveLength(0);
  });

  it("should have all checkboxes checked by default when 'Rapport détaillé' is selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const detailedReportRadio = await screen.findByRole("radio", {
      name: /^Rapport détaillé/,
      hidden: true,
    });
    fireEvent.click(detailedReportRadio);

    await waitFor(() => {
      expect(screen.getByText("Caractéristiques du site")).toBeInTheDocument();
    });

    // All checkboxes should be checked
    const checkboxes = screen.getAllByRole("checkbox", { hidden: true });
    expect(checkboxes).toHaveLength(7);
    checkboxes.forEach((checkbox) => {
      expect(checkbox).toBeChecked();
    });
  });

  it("should render the synthesis download only after clicking 'Télécharger le PDF'", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });

    // The synthesis download should not be rendered yet
    expect(screen.queryByTestId("synthesis-pdf-export-download")).not.toBeInTheDocument();

    const generateButton = screen.getByRole("button", { name: "Télécharger le PDF", hidden: true });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(screen.getByTestId("synthesis-pdf-export-download")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("pdf-export-download")).not.toBeInTheDocument();
  });

  it("should render PdfExportDownload only after clicking 'Télécharger le PDF' when 'Rapport détaillé' is selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const detailedReportRadio = await screen.findByRole("radio", {
      name: /^Rapport détaillé/,
      hidden: true,
    });
    fireEvent.click(detailedReportRadio);

    await waitFor(() => {
      expect(screen.getByText("Caractéristiques du site")).toBeInTheDocument();
    });

    // PdfExportDownload should not be rendered yet
    expect(screen.queryByTestId("pdf-export-download")).not.toBeInTheDocument();

    // Click "Télécharger le PDF" button
    const generateButton = screen.getByRole("button", { name: "Télécharger le PDF", hidden: true });
    fireEvent.click(generateButton);

    // Now PdfExportDownload should be rendered
    await waitFor(() => {
      expect(screen.getByTestId("pdf-export-download")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("synthesis-pdf-export-download")).not.toBeInTheDocument();
  });

  it("should disable 'Télécharger le PDF' button when no sections are selected for 'Rapport détaillé'", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const detailedReportRadio = await screen.findByRole("radio", {
      name: /^Rapport détaillé/,
      hidden: true,
    });
    fireEvent.click(detailedReportRadio);

    await waitFor(() => {
      expect(screen.getByText("Caractéristiques du site")).toBeInTheDocument();
    });

    // Uncheck all checkboxes
    const checkboxes = screen.getAllByRole("checkbox", { hidden: true });
    checkboxes.forEach((checkbox) => {
      fireEvent.click(checkbox);
    });

    // Generate button should be disabled
    const generateButton = screen.getByRole("button", { name: "Télécharger le PDF", hidden: true });
    expect(generateButton).toBeDisabled();
  });

  it("should keep 'Télécharger le PDF' button enabled for 'Synthèse' when no sections are selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const detailedReportRadio = await screen.findByRole("radio", {
      name: /^Rapport détaillé/,
      hidden: true,
    });
    fireEvent.click(detailedReportRadio);

    await waitFor(() => {
      expect(screen.getByText("Caractéristiques du site")).toBeInTheDocument();
    });

    // Uncheck all checkboxes, then go back to the synthesis
    const checkboxes = screen.getAllByRole("checkbox", { hidden: true });
    checkboxes.forEach((checkbox) => {
      fireEvent.click(checkbox);
    });
    fireEvent.click(screen.getByRole("radio", { name: /^Synthèse/, hidden: true }));

    const generateButton = screen.getByRole("button", { name: "Télécharger le PDF", hidden: true });
    expect(generateButton).toBeEnabled();
  });

  it("should pass selected sections to PdfExportDownload after generation", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const detailedReportRadio = await screen.findByRole("radio", {
      name: /^Rapport détaillé/,
      hidden: true,
    });
    fireEvent.click(detailedReportRadio);

    await waitFor(() => {
      expect(screen.getByText("Caractéristiques du site")).toBeInTheDocument();
    });

    // Uncheck site features
    const siteFeaturesCheckbox = screen.getByRole("checkbox", {
      name: /Caractéristiques du site/,
      hidden: true,
    });
    fireEvent.click(siteFeaturesCheckbox);

    // Click "Télécharger le PDF" button
    const generateButton = screen.getByRole("button", { name: "Télécharger le PDF", hidden: true });
    fireEvent.click(generateButton);

    // The mocked PdfExportDownload should show the selection state
    await waitFor(() => {
      expect(screen.getByTestId("pdf-export-download")).toBeInTheDocument();
    });

    const pdfExportDownload = screen.getByTestId("pdf-export-download");
    const selectedSections = JSON.parse(pdfExportDownload.textContent ?? "{}");

    expect(selectedSections.siteFeatures).toBe(false);
    expect(selectedSections.projectFeatures).toBe(true);
    expect(selectedSections.economicBalance).toBe(true);
  });

  it("should cancel the pending PDF when the selected document changes", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });

    fireEvent.click(screen.getByRole("button", { name: "Télécharger le PDF", hidden: true }));

    await waitFor(() => {
      expect(screen.getByTestId("synthesis-pdf-export-download")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("radio", { name: /^Rapport détaillé/, hidden: true }));

    await waitFor(() => {
      expect(screen.queryByTestId("synthesis-pdf-export-download")).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId("pdf-export-download")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Télécharger le PDF", hidden: true })).toBeEnabled();
  });

  it("should open directly on the PDF document choice with a cancel button", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    expect(screen.getByRole("button", { name: "Annuler", hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "PDF", hidden: true })).not.toBeInTheDocument();
  });
});
