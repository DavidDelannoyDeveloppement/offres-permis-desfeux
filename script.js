document.addEventListener("DOMContentLoaded", () => {
  const body = document.body;
  const launchScreen = document.getElementById("launch-screen");
  const switchButtons = document.querySelectorAll(".transmission-switch__btn");
  const priceElements = document.querySelectorAll(".offer-card__price");
  const detailLists = document.querySelectorAll(".js-details-list");
  const summaryElements = document.querySelectorAll(".js-summary");
  const pdfButtons = document.querySelectorAll(".js-print-pdf");
  const permitToggles = document.querySelectorAll(".permit-toggle");
  const docsToggleButtons = document.querySelectorAll(".js-toggle-docs");
  const paymentOfferCards = document.querySelectorAll(
    "#permis-b .offer-card, #permis-b-cs .offer-card, #permis-b-aac .offer-card, #permis-a2-passerelle-a .offer-card[data-payment-count]",
  );
  const finderPermitButtons = document.querySelectorAll("[data-filter-permit]");
  const finderTransmissionButtons = document.querySelectorAll("[data-filter-transmission]");
  const finderFinancingButtons = document.querySelectorAll("[data-filter-financing]");
  const finderTransmissionStep = document.getElementById("finder-transmission-step");
  const finderFinancingStep = document.getElementById("finder-financing-step");
  const finderFinancingNumber = document.getElementById("finder-financing-number");
  const finderStatus = document.getElementById("finder-status");
  const finderEmpty = document.getElementById("finder-empty");
  const finderReset = document.getElementById("finder-reset");
  const finderShowAll = document.getElementById("finder-show-all");

  const finderState = {
    permit: "",
    transmission: "",
    financing: "",
    showAll: false,
  };

  let currentMode = body.dataset.mode || "manuelle";

  function addPersonalBadge(card, withTransmission = false) {
    if (card.querySelector(".offer-card__meta")) return;

    const meta = document.createElement("div");
    meta.className = "offer-card__meta";
    meta.innerHTML =
      '<span class="offer-card__badge offer-card__badge--personal">Financement personnel</span>' +
      (withTransmission
        ? '<span class="offer-card__badge offer-card__badge--soft js-transmission-badge">Boîte manuelle</span>'
        : "");
    card.insertBefore(meta, card.querySelector("h3"));
  }

  function setCardMetadata(card, family, financing = "personnel", transmission = "none") {
    card.dataset.permitFamily = family;
    card.dataset.financing = financing;
    card.dataset.transmission = transmission;
    addPersonalBadge(card, transmission === "both");
  }

  function annotateStaticCards() {
    ["permis-b", "permis-b-cs", "permis-b-aac"].forEach((sectionId) => {
      document.querySelectorAll(`#${sectionId} .offer-card`).forEach((card) => {
        setCardMetadata(card, "b", "personnel", "both");
      });
    });

    document.querySelectorAll("#permis-am-levee-78 .offer-card").forEach((card) => {
      const title = card.querySelector("h3")?.textContent || "";
      setCardMetadata(card, title.includes("Levée 78") ? "b" : "am", "personnel", title.includes("Levée 78") ? "automatique" : "none");
    });

    document.querySelectorAll("#permis-remorque-reprise .offer-card").forEach((card) => {
      const title = card.querySelector("h3")?.textContent || "";
      setCardMetadata(card, title.includes("Reprise") ? "other" : "remorque");
    });

    document.querySelectorAll("#permis-a2-passerelle-a .offer-card").forEach((card) => {
      setCardMetadata(card, "moto");
    });
  }

  function allOfferCards() {
    return Array.from(document.querySelectorAll(".offer-card"));
  }

  function matchesPartialSelection(card) {
    if (finderState.permit && card.dataset.permitFamily !== finderState.permit) return false;
    if (finderState.financing && card.dataset.financing !== finderState.financing) return false;
    if (finderState.transmission) {
      const cardTransmission = card.dataset.transmission;
      if (cardTransmission !== "both" && cardTransmission !== finderState.transmission) return false;
    }
    return true;
  }

  function finderIsReady() {
    return Boolean(
      finderState.permit &&
      finderState.financing &&
      (finderState.permit !== "b" || finderState.transmission),
    );
  }

  function updateFinderAvailability() {
    finderFinancingButtons.forEach((button) => {
      const financing = button.dataset.filterFinancing;
      const available = allOfferCards().some((card) => {
        if (finderState.permit && card.dataset.permitFamily !== finderState.permit) return false;
        if (finderState.transmission) {
          const value = card.dataset.transmission;
          if (value !== "both" && value !== finderState.transmission) return false;
        }
        return card.dataset.financing === financing;
      });
      button.disabled = !available;
      if (!available && finderState.financing === financing) finderState.financing = "";
    });
  }

  function updateFinderButtons() {
    finderPermitButtons.forEach((button) => {
      button.classList.toggle("is-selected", button.dataset.filterPermit === finderState.permit);
    });
    finderTransmissionButtons.forEach((button) => {
      button.classList.toggle("is-selected", button.dataset.filterTransmission === finderState.transmission);
    });
    finderFinancingButtons.forEach((button) => {
      button.classList.toggle("is-selected", button.dataset.filterFinancing === finderState.financing);
    });
  }

  function openVisibleSections(shouldOpen) {
    document.querySelectorAll(".permit-section").forEach((section) => {
      const toggle = section.querySelector(".permit-toggle");
      const content = section.querySelector(".permit-content");
      if (!toggle || !content) return;
      const open = shouldOpen && !section.classList.contains("is-filtered-out");
      toggle.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      content.classList.toggle("is-open", open);
    });
  }

  function hideCatalogueUntilReady(message) {
    body.classList.remove("finder-active");
    allOfferCards().forEach((card) => card.classList.add("is-filtered-out"));
    document.querySelectorAll(".permit-section").forEach((section) => section.classList.add("is-filtered-out"));
    openVisibleSections(false);
    finderEmpty.hidden = false;
    finderEmpty.querySelector("strong").textContent = message;
    finderEmpty.querySelector("span").textContent = "Les prestations, échéances et documents apparaîtront après votre sélection.";
  }

  function applyFinder() {
    const isB = finderState.permit === "b";
    finderTransmissionStep.hidden = !isB || finderState.showAll;
    finderFinancingStep.hidden = !finderState.permit || finderState.showAll;
    finderFinancingNumber.textContent = isB ? "3" : "2";
    finderReset.hidden = !finderState.permit && !finderState.showAll;

    updateFinderAvailability();
    updateFinderButtons();

    if (finderState.showAll) {
      allOfferCards().forEach((card) => card.classList.remove("is-filtered-out"));
      document.querySelectorAll(".permit-section").forEach((section) => section.classList.remove("is-filtered-out"));
      openVisibleSections(false);
      finderEmpty.hidden = true;
      finderStatus.textContent = "Catalogue complet affiché — utilisez les rubriques pour parcourir les offres.";
      body.classList.add("finder-active");
      return;
    }

    if (!finderState.permit) {
      finderStatus.textContent = "Commencez par choisir le type de permis.";
      hideCatalogueUntilReady("Commencez par choisir le type de permis.");
      return;
    }

    if (isB && !finderState.transmission) {
      finderStatus.textContent = "Choisissez ensuite le type de boîte et le financement.";
      hideCatalogueUntilReady("Quel type de boîte souhaitez-vous ?");
      return;
    }

    if (!finderState.financing) {
      finderStatus.textContent = "Choisissez le mode de financement pour afficher les offres.";
      hideCatalogueUntilReady("Comment souhaitez-vous financer la formation ?");
      return;
    }

    const cards = allOfferCards();
    cards.forEach((card) => card.classList.toggle("is-filtered-out", !matchesPartialSelection(card)));
    document.querySelectorAll(".permit-section").forEach((section) => {
      const hasVisibleCard = Array.from(section.querySelectorAll(".offer-card")).some((card) => !card.classList.contains("is-filtered-out"));
      section.classList.toggle("is-filtered-out", !hasVisibleCard);
    });

    const count = cards.filter((card) => !card.classList.contains("is-filtered-out")).length;
    finderEmpty.hidden = count > 0;
    finderStatus.textContent = count > 1 ? `${count} formules correspondent à vos choix.` : `${count} formule correspond à vos choix.`;
    body.classList.add("finder-active");
    openVisibleSections(true);
    document.getElementById("catalogue-sections")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (launchScreen) {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.setTimeout(() => {
      launchScreen.classList.add("launch-screen--hidden");
      launchScreen.setAttribute("aria-hidden", "true");

      window.setTimeout(
        () => launchScreen.remove(),
        reducedMotion ? 120 : 460,
      );
    }, reducedMotion ? 250 : 1450);
  }

  function modeKey() {
    return currentMode === "automatique" ? "automatique" : "manuelle";
  }

  function updateSwitchState() {
    switchButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.mode === currentMode);
    });
    document.querySelectorAll(".js-transmission-badge").forEach((badge) => {
      badge.textContent = currentMode === "automatique" ? "Boîte automatique" : "Boîte manuelle";
    });
  }

  function updatePrices() {
    const key = modeKey();

    priceElements.forEach((priceEl) => {
      const value =
        key === "automatique"
          ? priceEl.dataset.priceAutomatique
          : priceEl.dataset.priceManuelle;

      if (value && value.trim() !== "") {
        priceEl.textContent = value;
      }
    });
  }

  function parsePrice(value) {
    const normalized = value
      .replace(/[\s\u00a0\u202f]/g, "")
      .replace("€", "")
      .replace(",", ".");

    const amount = Number.parseFloat(normalized);
    return Number.isFinite(amount) ? amount : 0;
  }

  function formatPaymentAmount(amountInCents) {
    return (
      new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amountInCents / 100) + "\u00a0€"
    );
  }

  function paymentCountFor(card) {
    const title = card.querySelector("h3")?.textContent.trim().toLocaleLowerCase("fr-FR");
    const sectionId = card.closest(".permit-section")?.id;

    if (title === "sérénité") return 6;
    if (sectionId === "permis-b" && title === "basique") return 3;
    return 4;
  }

  function paymentAmountsFor(card, totalInCents) {
    const configuredCount = Number.parseInt(card.dataset.paymentCount, 10);
    const count = Number.isInteger(configuredCount) && configuredCount > 0
      ? configuredCount
      : paymentCountFor(card);
    // Toutes les échéances précédant la dernière sont arrondies à l'euro
    // supérieur. Les arrhes prennent donc toujours l'arrondi supérieur et la
    // dernière échéance absorbe l'écart pour conserver exactement le total.
    const regularAmount = Math.ceil(totalInCents / count / 100) * 100;
    const lastAmount = totalInCents - regularAmount * (count - 1);

    return Array.from({ length: count }, (_, index) =>
      index === count - 1 ? lastAmount : regularAmount,
    );
  }

  function paymentLabel(card, index, count, isSerenity) {
    if (isSerenity && index === count - 1) {
      return "Avant examen, suivant besoins réels";
    }

    if (index === 0) {
      return "1re échéance (arrhes à l'inscription)";
    }

    return `${index + 1}e échéance`;
  }

  function createPaymentSchedules() {
    paymentOfferCards.forEach((card) => {
      if (card.querySelector(".offer-card__payments")) return;

      const details = card.querySelector(".offer-card__list");
      if (!details) return;

      const paymentBlock = document.createElement("section");
      const permitSectionId = card.closest(".permit-section")?.id;
      const showCicReminder = ["permis-b", "permis-b-cs", "permis-b-aac"].includes(
        permitSectionId,
      );
      paymentBlock.className = "offer-card__payments";
      paymentBlock.setAttribute("aria-label", "Modalités de paiement");
      paymentBlock.innerHTML =
        '<h4>Modalités de paiement</h4><ol class="offer-card__payment-list"></ol>' +
        (showCicReminder
          ? '<div class="offer-card__cic-reminder" role="note"><img src="./logo-cic.svg" alt="Logo CIC">Partenariat CIC</div>'
          : "");
      details.insertAdjacentElement("afterend", paymentBlock);
    });
  }

  function updatePaymentSchedules() {
    paymentOfferCards.forEach((card) => {
      const price = card.querySelector(".offer-card__price");
      const paymentList = card.querySelector(".offer-card__payment-list");
      if (!price || !paymentList) return;

      const totalInCents = Math.round(parsePrice(price.textContent) * 100);
      const paymentAmounts = paymentAmountsFor(card, totalInCents);
      const count = paymentAmounts.length;
      const isSerenity =
        card.querySelector("h3")?.textContent.trim().toLocaleLowerCase("fr-FR") ===
        "sérénité";

      paymentList.innerHTML = paymentAmounts.map((amount, index) => {
        return (
          "<li><span>" +
          paymentLabel(card, index, count, isSerenity) +
          '</span><strong class="payment-amount">' +
          formatPaymentAmount(amount) +
          "</strong></li>"
        );
      }).join("");
    });
  }

  function keepEuroSymbolsWithAmounts(root = document) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();

    while (node) {
      node.nodeValue = node.nodeValue.replace(/[ \t]+€/g, "\u00a0€");
      node = walker.nextNode();
    }
  }

  function escapePdfHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function compactText(value) {
    return String(value ?? "").replace(/\s+/g, " ").trim();
  }

  function collectOfferSheetData(card) {
    const section = card.closest(".permit-section");
    const sectionTitle = compactText(
      section?.querySelector(".permit-toggle__title")?.textContent || "Offre de formation",
    );
    const offerTitle = compactText(card.querySelector("h3")?.textContent || "Formule");
    const price = compactText(card.querySelector(".offer-card__price")?.textContent || "");
    const badges = Array.from(card.querySelectorAll(".offer-card__badge"))
      .map((badge) => compactText(badge.textContent))
      .filter(Boolean);

    const services = Array.from(card.querySelectorAll(".offer-card__list > li")).map((item) => {
      const clone = item.cloneNode(true);
      clone.querySelectorAll(".detail-price").forEach((priceNode) => priceNode.remove());
      return {
        label: compactText(clone.textContent).replace(/\s*:\s*$/, ""),
        price: compactText(item.querySelector(".detail-price")?.textContent || "Inclus"),
      };
    });

    const payments = Array.from(card.querySelectorAll(".offer-card__payment-list > li")).map((item) => ({
      label: compactText(item.querySelector("span")?.textContent || "Échéance"),
      amount: compactText(item.querySelector("strong")?.textContent || ""),
    }));

    return { sectionTitle, offerTitle, price, badges, services, payments };
  }

  function buildOfferSheetHtml(data) {
    const today = new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date());
    const logoUrl = new URL("./logo-desfeux-lancement.png", window.location.href).href;
    const title = `${data.sectionTitle} - ${data.offerTitle}`;
    const densityClass = data.services.length > 12 ? " sheet--dense" : "";
    const badges = data.badges.length
      ? data.badges.map((badge) => `<span>${escapePdfHtml(badge)}</span>`).join("")
      : "<span>École de Conduite DESFEUX</span>";
    const serviceSplitIndex = Math.ceil(data.services.length / 2);
    const renderServiceRows = (services) => services.map((service) => (
      `<tr><td>${escapePdfHtml(service.label)}</td><td>${escapePdfHtml(service.price)}</td></tr>`
    )).join("");
    const serviceColumns = [
      data.services.slice(0, serviceSplitIndex),
      data.services.slice(serviceSplitIndex),
    ].map((services) => `<table><tbody>${renderServiceRows(services)}</tbody></table>`).join("");
    const paymentRows = data.payments.length
      ? data.payments.map((payment) => (
        `<li><span>${escapePdfHtml(payment.label)}</span><strong>${escapePdfHtml(payment.amount)}</strong></li>`
      )).join("")
      : `<li><span>Modalités adaptées au financement choisi</span><strong>Voir l’agence</strong></li>`;

    return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapePdfHtml(title)}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    html, body { width: 210mm; height: 297mm; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; color: #252525; background: #fff; }
    .sheet { position: relative; width: 210mm; height: 297mm; padding: 8mm; overflow: hidden; }
    .header { min-height: 29mm; display: grid; grid-template-columns: 26mm 1fr 37mm; align-items: center; gap: 4mm; border-bottom: 1.2mm solid #159b8d; padding-bottom: 4mm; }
    .logo { width: 24mm; height: 24mm; object-fit: contain; }
    h1 { margin: 0; color: #505050; font-size: 16pt; line-height: 1.08; text-transform: uppercase; }
    .formula { margin: 2mm 0 0; color: #e4473a; font-size: 13pt; font-weight: 800; }
    .date { text-align: right; color: #666; font-size: 8pt; }
    .price { display: block; margin-top: 2mm; color: #159b8d; font-size: 18pt; font-weight: 800; white-space: nowrap; }
    .badges { display: flex; flex-wrap: wrap; gap: 1.5mm; }
    .badges span { padding: 1.2mm 2.4mm; border-radius: 10mm; background: #fff4e3; color: #9b6508; font-size: 7pt; font-weight: 800; }
    .main { display: flex; flex-direction: column; gap: 4mm; margin-top: 5mm; max-height: 213mm; overflow: hidden; }
    .panel { border: .35mm solid #ded8cf; border-radius: 3mm; overflow: hidden; background: #fff; }
    .panel h2 { margin: 0; padding: 2.7mm 3mm; background: #159b8d; color: #fff; font-size: 9pt; letter-spacing: .6pt; text-transform: uppercase; }
    .panel--orange h2 { background: #f0ab3d; color: #32260f; }
    .panel--red h2 { background: #e4473a; }
    .service-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4mm; padding: 0 1mm; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    td { padding: 1.55mm 2mm; border-bottom: .2mm solid #ece7df; font-size: 7.1pt; line-height: 1.24; vertical-align: middle; }
    td:last-child { width: 18mm; text-align: right; font-weight: 800; white-space: nowrap; }
    tr:last-child td { border-bottom: 0; }
    .total { display: flex; justify-content: space-between; gap: 3mm; padding: 3.2mm; background: #e7f7f4; color: #106f65; font-size: 12pt; font-weight: 900; }
    .checklist { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(5, auto); grid-auto-flow: column; gap: 2.7mm 5mm; margin: 0; padding: 4mm; list-style: none; }
    .checklist li { position: relative; padding-left: 4.5mm; font-size: 7.4pt; line-height: 1.3; }
    .checklist li::before { content: ""; position: absolute; left: 0; top: .2mm; width: 2.5mm; height: 2.5mm; border: .3mm solid #159b8d; }
    .bottom-grid { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 4mm; align-items: start; }
    .payments { margin: 0; padding: 4mm; list-style: none; display: grid; gap: 2.5mm; }
    .payments li { display: flex; justify-content: space-between; gap: 2mm; font-size: 7.4pt; line-height: 1.28; }
    .payments strong { color: #159b8d; white-space: nowrap; }
    .legal { padding: 4mm; font-size: 7pt; line-height: 1.4; }
    .legal p { margin: 0 0 2.5mm; }
    .legal p:last-child { margin-bottom: 0; }
    .footer { position: absolute; left: 8mm; right: 8mm; bottom: 8mm; border-top: .7mm solid #f0ab3d; padding-top: 3.5mm; display: grid; grid-template-columns: 1.25fr 1fr; gap: 4mm; }
    .footer h2 { margin: 0 0 1.5mm; color: #505050; font-size: 8pt; text-transform: uppercase; }
    .agencies { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2mm 3mm; font-size: 6.4pt; line-height: 1.25; }
    .agencies strong { color: #159b8d; }
    .contact { font-size: 6.6pt; line-height: 1.35; }
    .contact strong { color: #e4473a; }
    .quality { margin-top: 2mm; padding: 2mm; background: #f7f5f1; border-radius: 2mm; font-size: 6pt; line-height: 1.25; }
    .formations { grid-column: 1 / -1; color: #555; font-size: 6.2pt; line-height: 1.25; }
    .sheet--dense td { padding-top: 1.3mm; padding-bottom: 1.3mm; font-size: 6.8pt; }
    @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
  </style>
</head>
<body>
  <main class="sheet${densityClass}">
    <header class="header">
      <img class="logo" src="${escapePdfHtml(logoUrl)}" alt="École de Conduite DESFEUX">
      <div>
        <h1>${escapePdfHtml(data.sectionTitle)}</h1>
        <p class="formula">Formule ${escapePdfHtml(data.offerTitle)}</p>
        <div class="badges">${badges}</div>
      </div>
      <div class="date">Fiche éditée le ${escapePdfHtml(today)}<span class="price">${escapePdfHtml(data.price)}</span></div>
    </header>

    <section class="main">
      <div class="panel">
        <h2>Prestations comprises</h2>
        <div class="service-columns">${serviceColumns}</div>
        <div class="total"><span>Total TTC</span><span>${escapePdfHtml(data.price)}</span></div>
      </div>

      <div class="panel panel--red">
        <h2>Pièces à fournir à l’inscription</h2>
        <ul class="checklist">
          <li>Mandat complété et signé.</li>
          <li>Deux timbres postaux au tarif en vigueur.</li>
          <li>Code d’une photo numérique récente.</li>
          <li>Pièce d’identité recto-verso du candidat, avec les bords apparents.</li>
          <li>Justificatif de domicile récent ou dernier avis d’imposition.</li>
          <li>Si le candidat est hébergé : attestation d’hébergement, pièce d’identité et justificatif de domicile de l’hébergeant.</li>
          <li>ASSR de niveau 2 signée, selon l’âge et la catégorie demandée.</li>
          <li>JDC, convocation ou recensement selon l’âge du candidat.</li>
          <li>Permis recto-verso si une catégorie a déjà été obtenue.</li>
        </ul>
      </div>

      <div class="bottom-grid">
        <div class="panel panel--orange">
          <h2>Informations importantes</h2>
          <div class="legal">
            <p>Toute formation doit être réglée dans son intégralité avant la présentation à l’examen du permis.</p>
            <p>Les arrhes ne sont pas restituées en cas de désistement. Toute somme impayée à sa date d’exigibilité peut produire des intérêts de retard et des frais de recouvrement.</p>
            <p><strong>Financements possibles :</strong> permis à 1 € par jour, CPF et bourse au permis selon l’éligibilité. <strong>Moyens de paiement :</strong> espèces, chèque, carte bancaire et solution de financement proposée par l’agence.</p>
          </div>
        </div>
        <div class="panel">
          <h2>Modalités de paiement</h2>
          <ol class="payments">${paymentRows}</ol>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div>
        <h2>Nos agences</h2>
        <div class="agencies">
          <div><strong>Caumont-sur-Aure</strong><br>7 rue Thiers - 14240</div>
          <div><strong>Villers-Bocage</strong><br>41 rue Pasteur - 14310</div>
          <div><strong>Tourville-sur-Odon</strong><br>31 route de Bretagne - 14210</div>
          <div><strong>Bayeux</strong><br>57 rue Montfiquet - 14400</div>
          <div><strong>Torigny-les-Villes</strong><br>10 B rue Havin - 50160</div>
        </div>
      </div>
      <div class="contact">
        <h2>Nous contacter</h2>
        <strong>ec.desfeux@gmail.com</strong><br>
        Caumont / Villers / Tourville : 02 31 36 11 30 - 06 47 05 74 59<br>
        Bayeux / Torigny : 02 31 10 16 56 - 07 87 72 78 32
        <div class="quality">Établissements engagés dans une démarche qualité pour les formations à la conduite. Certification Qualiopi délivrée au titre des actions de formation.</div>
      </div>
      <div class="formations"><strong>Nos formations :</strong> AM / BSR · A1 · A2 · passerelles moto · permis B manuel et automatique · B traditionnel · AAC · conduite supervisée · B96 · BE</div>
    </footer>
  </main>
</body>
</html>`;
  }

  function openOfferSheet(card) {
    const data = collectOfferSheetData(card);
    const sheetWindow = window.open("", "_blank");

    if (!sheetWindow) {
      alert("La fenêtre de génération a été bloquée. Autorisez les fenêtres contextuelles pour créer la fiche PDF.");
      return;
    }

    sheetWindow.document.open();
    sheetWindow.document.write(buildOfferSheetHtml(data));
    sheetWindow.document.close();
    const printWhenReady = () => {
      const previewOnly = new URLSearchParams(window.location.search).has("pdf-preview");
      if (!previewOnly && !window.DESFEUX_DISABLE_AUTO_PRINT) {
        window.setTimeout(() => {
          sheetWindow.focus();
          sheetWindow.print();
        }, 350);
      }
    };

    if (sheetWindow.document.readyState === "complete") {
      printWhenReady();
    } else {
      sheetWindow.addEventListener("load", printWhenReady, { once: true });
    }
  }

  function injectOfferSheetButtons() {
    document.querySelectorAll(".offer-card").forEach((card) => {
      const actions = card.querySelector(".offer-card__actions");
      if (!actions || actions.querySelector(".js-generate-offer-pdf")) return;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn--pdf js-generate-offer-pdf";
      button.textContent = "Générer la fiche PDF";
      button.setAttribute("aria-label", `Générer la fiche PDF de l’offre ${compactText(card.querySelector("h3")?.textContent)}`);
      actions.insertBefore(button, actions.firstChild);
    });
  }

  function updateDetails() {
    const key = modeKey();

    detailLists.forEach((listEl) => {
      const raw =
        key === "automatique"
          ? listEl.dataset.detailsAutomatique
          : listEl.dataset.detailsManuelle;

      if (!raw || raw.trim() === "") return;

      const items = raw
        .split("|")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);

      listEl.innerHTML = items.map((item) => `<li>${item}</li>`).join("");
    });
  }

  function updateSummaries() {
    const key = modeKey();

    summaryElements.forEach((summaryEl) => {
      const value =
        key === "automatique"
          ? summaryEl.dataset.summaryAutomatique
          : summaryEl.dataset.summaryManuelle;

      if (value && value.trim() !== "") {
        summaryEl.textContent = value;
      }
    });
  }

  function getPdfFileName(button) {
    if (button.dataset.pdfManuelle || button.dataset.pdfAutomatique) {
      return currentMode === "automatique"
        ? button.dataset.pdfAutomatique
        : button.dataset.pdfManuelle;
    }

    return button.dataset.pdf || "";
  }

  function updatePdfButtons() {
    pdfButtons.forEach((button) => {
      const fileName = getPdfFileName(button);
      const available = fileName && fileName.trim() !== "";

      button.disabled = !available;
      button.classList.toggle("is-disabled", !available);
    });
  }

  function refreshUI() {
    body.dataset.mode = currentMode;
    updateSwitchState();
    updatePrices();
    updateDetails();
    updateSummaries();
    updatePaymentSchedules();
    updatePdfButtons();
    keepEuroSymbolsWithAmounts();
  }

  // ============================
  // 🔥 NOUVEAU : HIGHLIGHT CLICK
  // ============================
  document.addEventListener("click", (e) => {
    const sheetButton = e.target.closest(".js-generate-offer-pdf");
    if (sheetButton) {
      e.preventDefault();
      e.stopPropagation();
      const card = sheetButton.closest(".offer-card");
      if (card) openOfferSheet(card);
      return;
    }

    const li = e.target.closest(".offer-card__list li");
    if (!li) return;

    const list = li.closest(".offer-card__list");
    const wasHighlighted = li.classList.contains("is-highlighted");

    list.querySelectorAll("li").forEach((el) => {
      el.classList.remove("is-highlighted");
    });

    if (!wasHighlighted) {
      li.classList.add("is-highlighted");
    }
  });

  // ============================

  switchButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentMode = button.dataset.mode;
      refreshUI();
    });
  });

  finderPermitButtons.forEach((button) => {
    button.addEventListener("click", () => {
      finderState.showAll = false;
      finderState.permit = button.dataset.filterPermit;
      finderState.transmission = "";
      finderState.financing = "";
      applyFinder();
    });
  });

  finderTransmissionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      finderState.showAll = false;
      finderState.transmission = button.dataset.filterTransmission;
      currentMode = finderState.transmission;
      refreshUI();
      applyFinder();
    });
  });

  finderFinancingButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      finderState.showAll = false;
      finderState.financing = button.dataset.filterFinancing;
      applyFinder();
    });
  });

  finderReset?.addEventListener("click", () => {
    finderState.permit = "";
    finderState.transmission = "";
    finderState.financing = "";
    finderState.showAll = false;
    applyFinder();
    document.getElementById("offer-finder-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  finderShowAll?.addEventListener("click", () => {
    finderState.permit = "";
    finderState.transmission = "";
    finderState.financing = "";
    finderState.showAll = true;
    applyFinder();
  });

  pdfButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const fileName = getPdfFileName(button);

      if (!fileName) {
        alert("Aucun document disponible.");
        return;
      }

      window.open(`./pdf/${fileName}`, "_blank");
    });
  });

  docsToggleButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const targetId = button.getAttribute("aria-controls");
      const docsBlock = document.getElementById(targetId);
      if (!docsBlock) return;

      const isOpen = docsBlock.classList.contains("is-open");

      document.querySelectorAll(".offer-docs").forEach((block) => {
        block.classList.remove("is-open");
        block.style.display = "none";
      });

      document.querySelectorAll(".js-toggle-docs").forEach((btn) => {
        btn.setAttribute("aria-expanded", "false");
      });

      if (!isOpen) {
        docsBlock.classList.add("is-open");
        docsBlock.style.display = "grid";
        button.setAttribute("aria-expanded", "true");
      }
    });
  });

  permitToggles.forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const targetId = toggle.getAttribute("aria-controls");
      const target = document.getElementById(targetId);

      const isOpen = target.classList.contains("is-open");
      toggle.classList.toggle("is-open", !isOpen);
      toggle.setAttribute("aria-expanded", String(!isOpen));
      target.classList.toggle("is-open", !isOpen);
    });
  });

  annotateStaticCards();
  createPaymentSchedules();
  refreshUI();
  injectOfferSheetButtons();
  applyFinder();
});
