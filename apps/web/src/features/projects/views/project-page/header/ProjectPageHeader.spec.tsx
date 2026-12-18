import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { expect } from "vitest";

import { createStore } from "@/app/store/store";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import ProjectPageHeader from "./ProjectPageHeader";

const noop = () => {};
const link = { href: "#", onClick: noop };

function renderHeader(projectType: "URBAN_PROJECT" | "PHOTOVOLTAIC_POWER_PLANT") {
  render(
    <Provider store={createStore(getTestAppDependencies())}>
      <ProjectPageHeader
        projectId="project-1"
        projectName="Mon projet"
        projectType={projectType}
        siteId="site-1"
        siteName="Friche de Coutances"
        siteFeaturesHref="/sites/site-1"
        isDemoProject={false}
        onDuplicateProject={noop}
        onSuccessArchiveProject={noop}
        onExportModalOpened={noop}
        updateProjectLinkProps={link}
        createProjectLinkProps={link}
        documentationLinkProps={link}
        noMenu
      />
    </Provider>,
  );
}

describe("ProjectPageHeader", () => {
  it("shows the same photovoltaic pictogram as the project tiles", () => {
    renderHeader("PHOTOVOLTAIC_POWER_PLANT");

    expect(screen.getByRole("presentation", { hidden: true })).toHaveAttribute(
      "src",
      "/img/pictograms/development-plans/renewable-energy-production.svg",
    );
  });

  it("shows the urban project pictogram for an urban project", () => {
    renderHeader("URBAN_PROJECT");

    expect(screen.getByRole("presentation", { hidden: true })).toHaveAttribute(
      "src",
      "/img/pictograms/development-plans/urban-project.svg",
    );
  });
});
