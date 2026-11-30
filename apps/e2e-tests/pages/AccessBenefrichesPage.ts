import { expect, type Page } from "@playwright/test";

export class AccessBenefrichesPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async expectCurrentPage(): Promise<void> {
    await expect(this.page).toHaveURL((url) => url.pathname === "/acceder-a-benefriches");
  }

  async clickCreateAccount(): Promise<void> {
    await this.page.getByRole("link", { name: "Créer un compte" }).click();
  }

  async clickContinueWithEmail(): Promise<void> {
    // The button opens the login modal through the DSFR JS API, which the app imports
    // asynchronously and which can still be loading after the page's load event. Clicked before
    // DSFR has bound the modal, the button throws ("window.dsfr is not a function") and the modal
    // never opens: wait for the attribute DSFR sets on the modal once it is bound.
    await expect(this.page.locator("#request-auth-link-modal[data-fr-js-modal]")).toBeAttached();
    await this.page.getByRole("button", { name: "Continuer avec mon adresse e-mail" }).click();
  }
}
