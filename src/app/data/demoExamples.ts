/**
 * Demo examples for Regulatory Query and Legal Comparison modules.
 * All content is derived exclusively from documents in backend/documents/.
 */

export interface NormQueryExample {
  id: string;
  title: string;
  userQuestion: string;
  relatedRegulation: string;
  jurisdiction: string;
  documentIds: string[];
  expectedAnswer: string;
  source: string;
  articleRef?: string;
}

export interface LegalComparisonExample {
  id: string;
  scenario: string;
  countryA: string;
  countryB: string;
  documentIds: string[];
  documents: string;
  countryATreatment: string;
  countryBTreatment: string;
  mainDifference: string;
  complianceRecommendation: string;
}

export const NORM_QUERY_EXAMPLES: NormQueryExample[] = [
  {
    id: "nq-01",
    title: "Human review of automated credit decisions",
    userQuestion:
      "Our fintech uses an AI model to approve or deny credit applications without human involvement. What rights do data subjects have to challenge these automated decisions under Brazilian law?",
    relatedRegulation: "LGPD — Law No. 13,709/2018",
    jurisdiction: "Brazil",
    documentIds: ["lgpd"],
    expectedAnswer:
      "Under LGPD Article 20, the data subject may request review of decisions made solely on the basis of automated processing of personal data that affect their interests, including decisions intended to define their personal, professional, consumer, credit profile, or aspects of their personality. The controller must provide, upon request, clear and adequate information on the criteria and procedures used for the automated decision, subject to trade and industrial secrets. If the controller refuses to provide such information citing trade secrets, ANPD may conduct an audit to verify discriminatory aspects in the automated processing.",
    source: "Documents/brazil/LGPD_ENGLISH.md",
    articleRef: "Art. 20",
  },
  {
    id: "nq-02",
    title: "Profiling safeguards and human intervention in Chile",
    userQuestion:
      "We deploy a recruitment AI that scores candidates based on automated profiling. What safeguards must we implement for data subjects under Chilean personal data law?",
    relatedRegulation: "Law No. 21,719 — Personal Data Protection",
    jurisdiction: "Chile",
    documentIds: ["ley21719"],
    expectedAnswer:
      "Under Article 8 bis, data subjects have the right not to be subject to decisions based solely on automated processing, including profiling, that produce legal effects or significantly affect them, except where necessary for contract execution, with prior express consent, or where authorized by law with safeguards. In all cases of automated decisions, the controller must adopt measures ensuring the data subject's rights to information and transparency, to obtain an explanation, human intervention, to express their point of view, and to request a review of the decision. Profiling is defined as automated processing to evaluate or predict aspects such as professional performance, reliability, or behavior.",
    source: "Documents/chile/Ley_21719_CHILE_ENGLISH.md",
    articleRef: "Art. 8 bis",
  },
  {
    id: "nq-03",
    title: "Sensitive data consent for biometric employee monitoring",
    userQuestion:
      "Our company plans to use biometric access control that collects fingerprint data from employees in Mexico. What consent requirements apply under Mexican data protection law?",
    relatedRegulation: "LFPDPPP — Federal Law for the Protection of Personal Data Held by Private Parties (2025)",
    jurisdiction: "Mexico",
    documentIds: ["lfpdppp"],
    expectedAnswer:
      "Under Article 8, processing of sensitive personal data requires the data subject's express written consent, given through autograph signature, electronic signature, or any authentication mechanism. Databases containing sensitive data may not be created without justifying legitimate and specific purposes. Controllers must inform data subjects about the optional nature of providing sensitive data and the consequences of refusal.",
    source: "Documents/mexico/LFPDPPP_2025_MEXICO.md",
    articleRef: "Art. 8",
  },
  {
    id: "nq-04",
    title: "Opposition to automated hiring decisions in Mexico",
    userQuestion:
      "An employee wants to object to an automated performance evaluation that affects their promotion eligibility. Does Mexican data protection law provide a right to oppose such processing?",
    relatedRegulation: "LFPDPPP — Federal Law for the Protection of Personal Data Held by Private Parties (2025)",
    jurisdiction: "Mexico",
    documentIds: ["lfpdppp"],
    expectedAnswer:
      "Yes. Under Article 26, the data subject may object to processing when their personal data are subject to automated processing that produces unwanted legal effects or significantly affects their interests, rights, or freedoms, and are intended to evaluate, without human intervention, certain personal aspects or to analyze or predict professional performance, economic situation, health status, sexual preferences, reliability, or behavior. The right to object does not apply when processing is necessary to fulfill a legal obligation imposed on the controller.",
    source: "Documents/mexico/LFPDPPP_2025_MEXICO.md",
    articleRef: "Art. 26(2)",
  },
  {
    id: "nq-05",
    title: "Processing sensitive health data for an AI diagnostic tool",
    userQuestion:
      "Our health-tech startup wants to train an AI model on patients' biometric and health data in Colombia. What are the legal conditions for processing sensitive personal data?",
    relatedRegulation: "Law 1581 of 2012 — Statutory Law on Personal Data Protection",
    jurisdiction: "Colombia",
    documentIds: ["ley1581"],
    expectedAnswer:
      "Under Articles 5 and 6, sensitive data — including health and biometric data — are defined as data affecting privacy or whose improper use may generate discrimination. Processing of sensitive data is prohibited except in specific cases, including when the data subject has given explicit authorization, when necessary to safeguard vital interest, for judicial defense, or for historical, statistical, or scientific purposes with identity suppression measures. Decree 1377 further requires informing the data subject that they are not obliged to authorize sensitive data processing and obtaining express consent, and prohibits conditioning any activity on supplying sensitive data.",
    source: "Documents/colombia/Ley_1581_de_2012_COLOMBIA_ENGLISH.md",
    articleRef: "Arts. 5–6",
  },
  {
    id: "nq-06",
    title: "Privacy notice and processing policies in Colombia",
    userQuestion:
      "What information must our company disclose to users before collecting personal data for an AI-powered analytics platform operating in Colombia?",
    relatedRegulation: "Decree 1377 of 2013 + Law 1581 of 2012",
    jurisdiction: "Colombia",
    documentIds: ["ley1581"],
    expectedAnswer:
      "Under Decree 1377, controllers must develop information processing policies and, via privacy notice, inform data subjects at collection about: the controller's identity and contact details, the processing and its purpose, data subject rights, and mechanisms to access the full processing policy. Law 1581 Article 12 additionally requires informing the purpose of processing, the optional nature of answers concerning sensitive data, data subject rights, and the controller's identification and address. Controllers must retain proof of compliance and obtain prior, informed authorization except in legally exempt cases.",
    source: "Documents/colombia/Decreto_1377_de_2013_COLOMBIA_ENGLISH.md",
    articleRef: "Arts. 13–15 (Decree); Art. 12 (Law 1581)",
  },
  {
    id: "nq-07",
    title: "Data Protection Officer obligations in Brazil",
    userQuestion:
      "We are scaling our AI governance platform in Brazil and process large volumes of personal data. What are the DPO's core responsibilities under LGPD?",
    relatedRegulation: "LGPD — Law No. 13,709/2018",
    jurisdiction: "Brazil",
    documentIds: ["lgpd"],
    expectedAnswer:
      "Under Article 41, the controller must appoint a data protection officer (DPO). The DPO's identity and contact information must be publicly disclosed, preferably on the controller's website. The DPO's activities include accepting complaints and communications from data subjects and providing clarifications; receiving communications from ANPD and adopting measures; instructing employees and contractors on personal data protection practices; and performing other duties determined by the controller or supplementary rules. ANPD may establish rules on DPO definition and duties, including cases where appointment may be waived based on entity nature, size, or processing volume.",
    source: "Documents/brazil/LGPD_ENGLISH.md",
    articleRef: "Art. 41",
  },
  {
    id: "nq-08",
    title: "Data protection impact assessment before launching AI profiling",
    userQuestion:
      "Before launching a systematic profiling system that produces significant legal effects on individuals in Chile, is a data protection impact assessment mandatory?",
    relatedRegulation: "Law No. 21,719 — Personal Data Protection",
    jurisdiction: "Chile",
    documentIds: ["ley21719"],
    expectedAnswer:
      "Yes. Under Article 15 ter, when processing is likely to produce a high risk for data subject rights — considering nature, scope, context, technology, or purposes — the controller must perform a data protection impact assessment prior to starting operations. An impact assessment is always required for systematic and exhaustive evaluation of personal aspects based on automated processing or decisions, such as profiling, that produce significant legal effects. The Agency will publish guiding lists of processing types requiring assessment and minimum assessment guidelines covering processing description, purpose, necessity, proportionality, risk assessment, and mitigation measures.",
    source: "Documents/chile/Ley_21719_CHILE_ENGLISH.md",
    articleRef: "Art. 15 ter",
  },
  {
    id: "nq-09",
    title: "Transparency obligations for automated decisions in Chile",
    userQuestion:
      "We operate an AI-powered analytics platform in Chile that makes automated decisions affecting users. What transparency obligations must we meet?",
    relatedRegulation: "Law No. 21,719 — Personal Data Protection",
    jurisdiction: "Chile",
    documentIds: ["ley21719"],
    expectedAnswer:
      "Under Article 14 ter, controllers must permanently publish information on their processing policies and practices. Article 5(f) requires disclosure of significant information about the logic applied when automated processing is performed, including predicted consequences for the data subject. Article 8 bis additionally requires measures ensuring the data subject's rights to information, explanation, human intervention, and review of automated decisions.",
    source: "Documents/chile/Ley_21719_CHILE_ENGLISH.md",
    articleRef: "Arts. 5(f), 8 bis, 14 ter",
  },
  {
    id: "nq-10",
    title: "International data transfer restrictions from Colombia",
    userQuestion:
      "Our AI platform stores Colombian users' personal data on servers in a country without an adequacy decision. Is this transfer permitted under Colombian law?",
    relatedRegulation: "Law 1581 of 2012 — Statutory Law on Personal Data Protection",
    jurisdiction: "Colombia",
    documentIds: ["ley1581"],
    expectedAnswer:
      "Under Article 26, transfer of personal data to countries that do not provide adequate levels of data protection is prohibited. A country offers adequate protection when it complies with standards set by the SIC, which may not be inferior to those required by the law. Exceptions include express and unequivocal authorization from the data subject, medical data exchange for health reasons, banking transfers, international treaty transfers, transfers necessary for contract execution with authorization, and transfers required for public interest or judicial defense. Otherwise, the SIC must issue a declaration of conformity for the transfer.",
    source: "Documents/colombia/Ley_1581_de_2012_COLOMBIA_ENGLISH.md",
    articleRef: "Art. 26",
  },
];

export const LEGAL_COMPARISON_EXAMPLES: LegalComparisonExample[] = [
  {
    id: "lc-01",
    scenario:
      "A multinational bank uses fully automated AI to approve consumer credit lines across Brazil and Chile without human review.",
    countryA: "Brazil",
    countryB: "Chile",
    documentIds: ["lgpd", "ley21719"],
    documents: "LGPD (Brazil) + Law 21,719 (Chile)",
    countryATreatment:
      "LGPD Article 20 grants data subjects the right to request review of decisions made solely on automated processing affecting their interests, including credit profiling. Controllers must provide clear information on criteria and procedures used, subject to trade secrets.",
    countryBTreatment:
      "Law 21,719 Article 8 bis grants the right not to be subject to automated decisions including profiling that produce legal effects or significantly affect the data subject. Controllers must ensure transparency, explanation, human intervention, and the right to request decision review in all automated decision cases.",
    mainDifference:
      "Both jurisdictions protect against solely automated decisions with review rights, but Chile explicitly mandates human intervention, explanation, and transparency measures in all automated decision scenarios (including exceptions), while LGPD focuses on the right to request review and information on criteria.",
    complianceRecommendation:
      "Implement a human review workflow and explainability layer for credit decisions in both jurisdictions. Document decision logic and provide a unified contestation channel accessible to Brazilian and Chilean data subjects.",
  },
];

/** Flat list of demo user questions for search/autocomplete suggestions */
export const DEMO_QUERY_SUGGESTIONS = NORM_QUERY_EXAMPLES.map((e) => ({
  id: e.id,
  label: e.title,
  query: e.userQuestion,
  documentIds: e.documentIds,
}));
