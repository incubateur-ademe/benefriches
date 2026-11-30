import { render, screen, within } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { Provider } from "react-redux";

import { RouteProvider } from "@/app/router";
import { createStore } from "@/app/store/store";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import DevTilesComparisonPage from "./DevTilesComparisonPage";

function renderPage() {
  const store = createStore(getTestAppDependencies());
  const Wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>
      <RouteProvider>{children}</RouteProvider>
    </Provider>
  );
  return render(<DevTilesComparisonPage />, { wrapper: Wrapper });
}

const EXPECTED_CASES = [
  "Tuile projet : Projet urbain",
  "Tuile projet : Centrale photovoltaïque",
  "Tuile projet : Projet démo",
  "Tuile projet : Nom long",
  "Tuile « Évaluer un nouveau projet »",
  "Carte site : Site sans projet",
  "Carte site : Site avec 1 projet",
  "Carte site : Site démo avec 3 projets",
  "Carte site : Site avec 5 projets",
];

describe("DevTilesComparisonPage", () => {
  for (const caseTitle of EXPECTED_CASES) {
    it(`shows « ${caseTitle} » with the current and the new version side by side`, () => {
      renderPage();

      const comparison = screen.getByRole("region", { name: caseTitle });
      expect({
        current: within(comparison).queryByText("Actuel") !== null,
        new: within(comparison).queryByText("Nouveau") !== null,
      }).toEqual({ current: true, new: true });
    });
  }
});
