const websiteKnowledge = {
  identity: {
    displayedName: "JanSahay",
    nameNote: "JanSahay is the complete displayed brand name. The website does not publish an expanded acronym.",
    tagline: "Clearer information. A better place to start.",
    purpose: "An educational project that helps people explore government support schemes through plain-language starting points and links to official sources.",
    status: "JanSahay is not a government service, does not represent a government department, and does not decide eligibility or approve applications.",
  },
  pages: [
    { name: "Home and user dashboard", path: "/home", purpose: "Starting point for discovering support. Signed-in users see trending schemes, newest additions, and recommendations based on selected categories." },
    { name: "Explore schemes", path: "/schemes", purpose: "Search and browse the scheme catalogue by scheme, topic, need, or category." },
    { name: "Find my match", path: "/matcher", purpose: "Narrow scheme suggestions by the support someone is looking for and who it is for." },
    { name: "Saved schemes", path: "/saved", purpose: "Review schemes bookmarked by the signed-in account." },
    { name: "Scheme details", path: "/schemes/:id", purpose: "Review a scheme summary, potential benefit, eligibility, preparation checklist, steps, and official source when supplied." },
    { name: "Scheme guide", purpose: "Ask questions about JanSahay, catalogue information, and current scheme interest trends." },
    { name: "Profile", path: "/profile", purpose: "Review account details and preferences, including interface language." },
    { name: "About the developers", path: "/about", purpose: "Learn about the educational project and its software development team." },
    { name: "Admin console", path: "/admin", purpose: "Restricted workspace for authorized administrators to manage schemes and accounts and view dashboard analytics." },
  ],
  features: [
    "The site interface is available in English, Hindi, and Kannada.",
    "People can search the catalogue, filter by category, view scheme details, open the official scheme page, and bookmark schemes to their account.",
    "During sign-up, users can select who they are looking for schemes for, such as a student, farmer, worker, family, or business owner. Recommendations match those choices against the audience and category fields in the live scheme catalogue.",
    "The signed-in dashboard shows the most opened official scheme pages from the last 30 days, recently added schemes, and recommendations matched to the audience selected during sign-up. Official-page opens measure interest, not completed applications.",
    "The match finder uses support needs and intended audience to narrow possible scheme matches; a match is only a starting point, not an eligibility decision.",
    "Accounts use email verification codes during sign-up and sign-in when email delivery is configured.",
    "The admin console includes scheme create, edit, and delete controls; account role and suspension controls; and user, catalogue, and trend analytics.",
    "Scheme trending is measured by recorded clicks on official scheme links during the last 30 days. A click is interest activity and is not evidence that a person applied or was approved.",
  ],
  supportedMatchNeeds: ["Education", "Healthcare", "Housing", "Income support", "Start or grow a business", "Banking"],
  supportedMatchAudiences: ["Student", "Farmer", "Worker", "Family", "Business owner"],
  guardrails: [
    "Scheme information can be incomplete or change. Always check current eligibility, benefit, dates, and application requirements with the official source.",
    "Do not say JanSahay submits, tracks, or approves a government application; it provides information and links to official sites.",
    "Do not invent contact details, policies, scheme facts, or an expansion for the JanSahay name. State when the website has not published an answer.",
    "Never reveal another user's personal records, account credentials, or private admin data. The current authenticated user may ask about their own display name and saved scheme names when that context is supplied.",
  ],
};

export default websiteKnowledge;
