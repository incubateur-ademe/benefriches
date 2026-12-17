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
  it("should have 'Télécharger' button disabled when no format is selected", () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const downloadButton = screen.getByRole("button", { name: "Télécharger", hidden: true });
    expect(downloadButton).toBeDisabled();
  });

  it("should have Excel and Share link options disabled", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const excelRadio = screen.getByRole("radio", { name: /Tableur Excel/, hidden: true });
    expect(excelRadio).toBeDisabled();

    const shareLinkRadio = screen.getByRole("radio", { name: /Lien à partager/, hidden: true });
    expect(shareLinkRadio).toBeDisabled();
  });

  it("should show 'Suivant' button when PDF is selected on format selection step", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Suivant", hidden: true })).toBeInTheDocument();
    });
  });

  it("should select 'Synthèse' by default on PDF document step", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });
    expect(
      screen.getByRole("radio", { name: /^Rapport détaillé/, hidden: true }),
    ).not.toBeChecked();
  });

  it("should not show section checkboxes when 'Synthèse' is selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });

    expect(screen.queryAllByRole("checkbox", { hidden: true })).toHaveLength(0);
  });

  it("should have all checkboxes checked by default when 'Rapport détaillé' is selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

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

  it("should render the synthesis download only after clicking 'Générer le PDF'", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });

    // The synthesis download should not be rendered yet
    expect(screen.queryByTestId("synthesis-pdf-export-download")).not.toBeInTheDocument();

    const generateButton = screen.getByRole("button", { name: "Générer le PDF", hidden: true });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(screen.getByTestId("synthesis-pdf-export-download")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("pdf-export-download")).not.toBeInTheDocument();
  });

  it("should render PdfExportDownload only after clicking 'Générer le PDF' when 'Rapport détaillé' is selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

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

    // Click "Générer le PDF" button
    const generateButton = screen.getByRole("button", { name: "Générer le PDF", hidden: true });
    fireEvent.click(generateButton);

    // Now PdfExportDownload should be rendered
    await waitFor(() => {
      expect(screen.getByTestId("pdf-export-download")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("synthesis-pdf-export-download")).not.toBeInTheDocument();
  });

  it("should disable 'Générer le PDF' button when no sections are selected for 'Rapport détaillé'", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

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
    const generateButton = screen.getByRole("button", { name: "Générer le PDF", hidden: true });
    expect(generateButton).toBeDisabled();
  });

  it("should keep 'Générer le PDF' button enabled for 'Synthèse' when no sections are selected", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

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

    const generateButton = screen.getByRole("button", { name: "Générer le PDF", hidden: true });
    expect(generateButton).toBeEnabled();
  });

  it("should pass selected sections to PdfExportDownload after generation", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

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

    // Click "Générer le PDF" button
    const generateButton = screen.getByRole("button", { name: "Générer le PDF", hidden: true });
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

  it("should reset the generated PDF when the selected document changes", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeChecked();
    });

    fireEvent.click(screen.getByRole("button", { name: "Générer le PDF", hidden: true }));

    await waitFor(() => {
      expect(screen.getByTestId("synthesis-pdf-export-download")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("radio", { name: /^Rapport détaillé/, hidden: true }));

    await waitFor(() => {
      expect(screen.queryByTestId("synthesis-pdf-export-download")).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId("pdf-export-download")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Générer le PDF", hidden: true })).toBeEnabled();
  });

  it("should show 'Retour' button on PDF document step and go back to format selection", async () => {
    renderWithProviders(<ExportImpactsModal projectId="project-1" siteId="site-1" />);

    const pdfRadio = screen.getByRole("radio", { name: "PDF", hidden: true });
    fireEvent.click(pdfRadio);

    const nextButton = screen.getByRole("button", { name: "Suivant", hidden: true });
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: /^Synthèse/, hidden: true })).toBeInTheDocument();
    });

    // Should show "Retour" button instead of "Annuler"
    expect(screen.getByRole("button", { name: "Retour", hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Annuler", hidden: true })).not.toBeInTheDocument();

    // Click "Retour" button
    const backButton = screen.getByRole("button", { name: "Retour", hidden: true });
    fireEvent.click(backButton);

    // Should be back to format selection step
    await waitFor(() => {
      expect(screen.getByRole("radio", { name: "PDF", hidden: true })).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("radio", { name: /^Synthèse/, hidden: true }),
    ).not.toBeInTheDocument();
  });
});
