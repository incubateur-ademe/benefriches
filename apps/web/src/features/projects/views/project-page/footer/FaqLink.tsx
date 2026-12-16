import AboutImpactsModalButton from "../about-impacts-modal/AboutImpactsModalButton";

export default () => (
  <div className="py-8">
    💡 Comment sont calculés les indicateurs ? Qu’est-ce qu’un impact monétarisé ? Bénéfriches
    répond à toutes vos questions dans sa
    <AboutImpactsModalButton
      buttonProps={{
        className: "ml-2",
        children: "FAQ",
        iconId: "fr-icon-questionnaire-line",
        size: "small",
        priority: "tertiary",
      }}
    />
    .
  </div>
);
