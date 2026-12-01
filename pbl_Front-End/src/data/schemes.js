export const schemes = [
  {
    id: "pm-kisan", name: "PM-KISAN", category: "Agriculture",
    summary: "Income support for eligible landholding farmer families.",
    benefit: "₹6,000 per year", eligibility: "Eligible landholding farmer families",
    audience: ["Farmer"], need: ["Income support"], official: "https://pmkisan.gov.in/",
    updated: "Central government", color: "sage", image: "/scheme-art/agriculture.svg",
    documents: ["Aadhaar number (or permitted alternate identity details where applicable)", "Bank account number and IFSC code", "Land ownership record details used by your State/UT", "Mobile number, if available; it helps receive updates"],
    procedure: ["Check the eligibility rules and confirm that your land records are current with your State/UT.", "Use New Farmer Registration on the PM-KISAN portal or ask a Common Service Centre for help.", "Provide identity and bank details, then complete the required eKYC.", "Track registration and payment status on the official portal."],
    checklistNote: "State land-record rules and identity requirements can differ. The portal or your State/UT will confirm what applies.",
  },
  {
    id: "nsp", name: "National Scholarship Portal", category: "Education",
    summary: "A place to find scholarships offered by government departments.",
    benefit: "Depends on the scholarship", eligibility: "Varies by scholarship and applicant",
    audience: ["Student"], need: ["Education"], official: "https://scholarships.gov.in/",
    updated: "Central government", color: "lavender", image: "/scheme-art/education.svg",
    documents: ["One Time Registration (OTR) on the National Scholarship Portal", "Aadhaar or the identity option accepted for OTR, plus an active mobile number", "Bank account details", "Scheme-specific proof when requested, such as income, category, marks, disability, or institution documents"],
    procedure: ["Check the portal for the current academic year and find a scholarship that matches your situation.", "Complete OTR, sign in, and fill in that scholarship’s application.", "Upload the documents listed in the specific scholarship form and submit before its deadline.", "Follow application status and complete any institution verification requested."],
    checklistNote: "Document lists, eligibility, and application windows are different for each scholarship. Follow the selected scheme’s form.",
  },
  {
    id: "pmjay", name: "Ayushman Bharat PM-JAY", category: "Healthcare",
    summary: "Health cover for eligible families at empanelled hospitals.",
    benefit: "Up to ₹5 lakh per eligible family per year", eligibility: "Based on applicable government criteria",
    audience: ["Family"], need: ["Healthcare"], official: "https://pmjay.gov.in/",
    updated: "Central government", color: "rose", image: "/scheme-art/healthcare.svg",
    documents: ["Identity proof for beneficiary verification (Aadhaar is commonly used; other accepted options may be available)", "Ration card or another family/household record if requested for matching", "Mobile number for verification, where required"],
    procedure: ["Check whether your household or senior citizen category is covered under current PM-JAY rules.", "Visit the official beneficiary service, an Ayushman Mitra at an empanelled hospital, or an authorised CSC.", "Complete identity and family/beneficiary verification and provide any records requested.", "Ask the authorised centre how to download or collect the Ayushman card after verification."],
    checklistNote: "Eligibility and accepted records depend on the beneficiary category and State/UT process. Do not pay an unauthorised person for enrolment.",
  },
  {
    id: "pmay", name: "Pradhan Mantri Awas Yojana", category: "Housing",
    summary: "Housing support for eligible households in rural and urban areas.",
    benefit: "Support varies by scheme and location", eligibility: "Households meeting the applicable criteria",
    audience: ["Family"], need: ["Housing"], official: "https://pmay-urban.gov.in/guideline",
    updated: "Central government", color: "sand", image: "/scheme-art/housing.svg",
    documents: ["Aadhaar and details for the applicant’s family members", "Current and permanent address details", "Income and household details required by the selected PMAY component", "Bank details and land/property or project details where the component asks for them"],
    procedure: ["First identify whether PMAY-Urban or PMAY-Gramin applies to your household and location.", "Check the latest eligibility and application route with the official portal, local body, or Gram Panchayat.", "Submit the relevant form with household and supporting details through the authorised route.", "Keep the acknowledgement and respond to local verification or survey requests."],
    checklistNote: "PMAY has separate rural and urban components, and the documents and application route vary. Confirm the current checklist locally before applying.",
  },
  {
    id: "mudra", name: "Pradhan Mantri MUDRA Yojana", category: "Business",
    summary: "Loans through participating lenders for eligible small businesses.",
    benefit: "Loan terms depend on lender and category", eligibility: "Eligible small business owners",
    audience: ["Business owner"], need: ["Start or grow a business"], official: "https://financialservices.gov.in/pradhan-mantri-mudra-yojana-pmmy",
    updated: "Central government", color: "blue", image: "/scheme-art/business.svg",
    documents: ["KYC identity, address, and PAN details as required by the lender", "Business activity, ownership, and registration proof where applicable", "Loan purpose, estimated costs or quotations, and a business plan/project details", "Bank statements or financial records if requested by the lender"],
    procedure: ["Choose a participating bank, NBFC, or other MUDRA lending institution and check its current product and eligibility.", "Select the loan category and amount that fit the business need.", "Submit the lender’s application with KYC and the business documents it requests.", "Respond to appraisal or verification and review the lender’s written terms before accepting."],
    checklistNote: "MUDRA loans are made by participating lenders. Each lender sets its application checklist, appraisal, and terms; these are typical examples, not a guaranteed list.",
  },
  {
    id: "jan-dhan", name: "Pradhan Mantri Jan-Dhan Yojana", category: "Financial",
    summary: "Basic banking access for people who are unbanked or underserved.",
    benefit: "Banking services; other benefits depend on scheme rules", eligibility: "Individuals meeting account-opening requirements",
    audience: ["Family", "Worker"], need: ["Banking"], official: "https://pmjdy.gov.in/",
    updated: "Central government", color: "mint", image: "/scheme-art/banking.svg",
    documents: ["Aadhaar, if available", "If Aadhaar is unavailable, an officially accepted identity document such as voter ID, driving licence, PAN, passport, or NREGA job card", "A recent photograph and basic personal details requested by the bank"],
    procedure: ["Visit a bank branch or Bank Mitra and ask to open a PMJDY basic savings account.", "Complete the account form and KYC using an accepted identity document.", "Provide any additional details requested by the bank and keep the account acknowledgement.", "Ask the bank to explain account features and any eligibility conditions for linked benefits."],
    checklistNote: "The bank confirms which documents it can accept. Special simplified KYC routes have conditions; ask the branch if you do not have an officially valid document.",
  },
];

export const schemeCategories = ["All areas", ...new Set(schemes.map((scheme) => scheme.category))];

const categoryArtwork = {
  agriculture: "/scheme-art/agriculture.svg",
  education: "/scheme-art/education.svg",
  healthcare: "/scheme-art/healthcare.svg",
  health: "/scheme-art/healthcare.svg",
  housing: "/scheme-art/housing.svg",
  business: "/scheme-art/business.svg",
  financial: "/scheme-art/banking.svg",
  finance: "/scheme-art/banking.svg",
  banking: "/scheme-art/banking.svg",
};

export function defaultSchemeImage(category) {
  return categoryArtwork[String(category || "").trim().toLowerCase()] || "";
}
