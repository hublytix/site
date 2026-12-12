/* Legal pages for hublytix.ai. Plain data, rendered by <Legal /> in App.jsx. Strings may hold [[/path|label]] links and hello@hublytix.ai. No dashes in copy. */
export const LEGAL_UPDATED = "December 12, 2026";
const ENTITY = "Hublytix LLP";
const ADDRESS = "12, Thirumagal Nagar 1st, Rajakilpakkam, Tambaram, Kanchipuram 600073, Tamil Nadu, India";

export const LEGAL = {
  privacy: {
    kicker: "Privacy Policy",
    title: "Privacy Policy",
    lede: "How Hublytix LLP collects, uses and protects personal data when you visit hublytix.ai, buy a digital product, book a call or work with us.",
    sections: [
      { h: "1. Who we are", p: [
        "This Privacy Policy applies to hublytix.ai (the \u201cSite\u201d) and to the services run by " + ENTITY + " (\u201cHublytix\u201d, \u201cwe\u201d, \u201cus\u201d): Agentic AI Deployment, Full-Service Digital Growth, Design for Anything & Everything, digital products such as the Meta Ads Fix Kit, and paid consultation bookings (together, the \u201cServices\u201d).",
        ENTITY + " is a limited liability partnership registered in India (LLP Identification Number ACY-8903). Registered office: " + ADDRESS + ".",
        "For the personal data described below, Hublytix is the data fiduciary (data controller). When we work inside a client's own accounts or data as part of an engagement, we act on the client's instructions and the client's own policies and the written engagement terms also apply.",
      ] },
      { h: "2. What we collect", p: [
        "Information you give us:",
        ["Enquiries: your name, email address, company, goals and anything else you write when you email hello@hublytix.ai or use the contact form on the Site (the form opens a pre-filled email in your own email app, so the message reaches us only when you send it).",
         "Purchases and bookings: name, email address, phone number, payment identifier, amount, date and status of the payment, collected by Razorpay at checkout and shared with us so we can deliver what you bought.",
         "Engagements: business contact details, brand and campaign information, and access you choose to give us so that we can deliver the work.",
         "Support: your emails to us and our replies."],
        "Information collected automatically:",
        ["Device and usage data such as IP address, browser and device type, pages viewed, referring page, approximate location and on-site events, collected through Google Analytics 4.",
         "Advertising identifiers such as the Meta Pixel cookie values (fbp, fbc) and ad click identifiers, only as described in Section 4.",
         "Your cookie choice, stored as hublytix_consent_v1 in your browser (see our [[/cookies|Cookie Policy]])."],
        "We do not store your payment card number, UPI ID, net banking credentials or other payment credentials. Those are entered on Razorpay's checkout and handled by Razorpay.",
      ] },
      { h: "3. How and why we use data", p: [
        ["To deliver what you ask for: provide the Meta Ads Fix Kit after payment is confirmed, hold a booked call, and perform engagement work.",
         "To take payments, issue receipts and meet tax and accounting duties.",
         "To reply to enquiries and send service messages about your order or booking.",
         "To understand how the Site is used and to improve it, using analytics.",
         "To measure and improve our own advertising, where you accept advertising cookies.",
         "To keep the Site and our systems secure, prevent fraud and abuse, and fix errors.",
         "To comply with law and respond to lawful requests."],
        "Where the EU or UK GDPR applies, our legal bases are performance of a contract (orders, bookings, engagements), legitimate interests (security, analytics, running and improving our business), legal obligation (tax and accounting) and consent (advertising cookies and optional tracking). Under India's Digital Personal Data Protection Act, 2023 (DPDP Act), we process personal data on the basis of your consent or for the legitimate uses the Act allows, such as performing a transaction you requested.",
      ] },
      { h: "4. Analytics, advertising and cookie consent", p: [
        "Google Analytics 4 with Google Consent Mode v2. The Site sets Consent Mode defaults before Google tags load. Analytics storage is on by default so that visits are counted, and you can turn it off at any time through the cookie banner. Ad storage, ad user data and ad personalization stay denied until you accept. Your choice is stored and applied on later visits.",
        "Meta Pixel. The Meta Pixel (ID 1903002924464029) is loaded with consent revoked. It sends no events to Meta until you press OK in the cookie banner, and you can opt out again at any time.",
        "Meta Conversions API. When you buy the Meta Ads Fix Kit, our server may send a purchase event to Meta for ad measurement. The event can include your email address and phone number in hashed (SHA-256) form, an event identifier, the Meta browser identifiers described above, and the order value. Meta processes this under its own privacy policy.",
        "Website visitor identification. If you press OK in the cookie banner, a tool from Factors.ai may load to help us understand which companies visit the Site. It is never loaded if you press Opt out.",
        "You can change your mind later by clearing the hublytix_consent_v1 entry in your browser storage and cookies, which shows the banner again, or by emailing us. You can also use browser settings, Google's opt-out add-on, or Meta's ad preference controls.",
      ] },
      { h: "5. Who we share data with", p: [
        "We do not sell personal data. We share it only with service providers and platforms needed to run the Site and the Services, and only as needed:",
        ["Razorpay, for payment processing and payment verification.",
         "Vercel, which hosts the Site and runs the server functions that deliver the kit.",
         "Google (Google Analytics 4) for analytics.",
         "Meta Platforms (Meta Pixel and Conversions API) for ad measurement, when you consent or when you buy.",
         "TidyCal, which runs the scheduling page where you pick your slot after paying for a consultation.",
         "Factors.ai, only if you press OK in the cookie banner.",
         "Our email and productivity providers, professional advisers such as accountants, and authorities where the law requires."],
        "If our business is sold or reorganised, personal data may be transferred to the successor, which must honour this Policy.",
      ] },
      { h: "6. International transfers", p: [
        "We are based in India. Several providers named above process data in the United States and other countries, so your personal data may leave your country. Where the EU or UK GDPR applies, we rely on safeguards such as Standard Contractual Clauses and the providers' own transfer mechanisms. Under the DPDP Act, we transfer data only to countries and recipients that the Central Government has not restricted.",
      ] },
      { h: "7. How long we keep data", p: [
        ["Payment and invoice records: for as long as Indian tax, accounting and company law require.",
         "Enquiry and engagement emails: while the relationship is active and for a reasonable period afterward, then deleted or archived.",
         "Kit delivery records (payment identifier and the email or phone used to look up your purchase): for as long as you need access to the kit and as required to handle disputes and refunds.",
         "Analytics and advertising data: according to the retention settings of the relevant provider and for no longer than needed.",
         "Your cookie choice: up to 180 days, unless you clear it sooner."],
        "When data is no longer needed we delete it or make it anonymous, unless the law requires us to keep it.",
      ] },
      { h: "8. Your rights", p: [
        "Depending on where you live, you may have these rights:",
        ["Access: ask for a summary of the personal data we hold and how we process it.",
         "Correction: ask us to fix inaccurate or incomplete data.",
         "Deletion: ask us to erase data that is no longer needed, subject to legal retention duties.",
         "Withdraw consent or opt out: change your cookie choice, or tell us to stop optional processing.",
         "Objection, restriction and portability: where the GDPR applies.",
         "Grievance redressal and nomination: under the DPDP Act, you can raise a grievance with us and nominate another person to exercise your rights if you die or become incapacitated."],
        "To use any of these rights, email hello@hublytix.ai with the email address or phone number you used with us. We may need to confirm your identity first and aim to respond within 30 days, or sooner where the law says so. If we have not resolved your grievance, you may complain to the Data Protection Board of India or, if you are in the EU or UK, to your local supervisory authority.",
      ] },
      { h: "9. Security", p: [
        "We use measures suited to the risk, including encrypted connections (TLS), access controls, encrypted storage of the paid kit files, verification of every payment before the kit is released, and careful limits on who can see order data. No system is perfectly secure. If a personal data breach affects you, we will notify you and the authorities where the law requires.",
      ] },
      { h: "10. Children", p: [
        "The Services are for businesses and adults. We do not knowingly collect personal data from children under 18. If you believe a child has given us data, email us and we will delete it.",
      ] },
      { h: "11. Links to other sites", p: [
        "The Site may link to third-party sites such as Razorpay, TidyCal, LinkedIn, Instagram and Facebook. Their privacy practices are their own, and we are not responsible for them.",
      ] },
      { h: "12. Changes to this Policy", p: [
        "We may update this Policy as our Services or the law change. We will change the \u201cLast updated\u201d date above and, for material changes, take reasonable steps to tell you.",
      ] },
      { h: "13. Contact and grievance officer", p: [
        "Grievance Officer: Kirthika, Designated Partner, " + ENTITY,
        "Email: hello@hublytix.ai",
        "Post: " + ENTITY + ", " + ADDRESS,
        "We acknowledge requests promptly and resolve grievances within the period the law allows.",
      ] },
    ],
  },

  terms: {
    kicker: "Terms of Service",
    title: "Terms of Service",
    lede: "The terms that apply when you use hublytix.ai, buy a Hublytix product, book a consultation or hire Hublytix to deliver work.",
    sections: [
      { h: "1. Who these Terms are with", p: [
        "These Terms of Service (\u201cTerms\u201d) are an agreement between you (and the business you represent) and " + ENTITY + ", an LLP registered in India with its registered office at " + ADDRESS + ". By using hublytix.ai, paying for a product or booking, or engaging us, you accept these Terms and our [[/privacy|Privacy Policy]], [[/refunds|Refund and Cancellation Policy]] and [[/cookies|Cookie Policy]]. If you do not accept them, please do not use the Site or the Services.",
      ] },
      { h: "2. What Hublytix offers", p: [
        "Hublytix is an AI-native orchestration studio. Our Services are:",
        ["Agentic AI Deployment: designing, building and running AI agents and workflows for a client's operations.",
         "Full-Service Digital Growth: agent-ready websites, SEO, AEO and GEO, paid media, email and related marketing work.",
         "Design for Anything & Everything: logo, branding, social and ad creative, directed by a human designer and produced with AI.",
         "Digital products and guides, such as the Meta Ads Fix Kit.",
         "Paid consultation and strategy call bookings."],
        "We may change, add or retire Services, and we may update the Site, at any time.",
      ] },
      { h: "3. Engagements and written scopes", p: [
        "Custom work is agreed in a written proposal, statement of work or order (an \u201cEngagement\u201d) that sets out scope, deliverables, timelines and fees. If an Engagement document conflicts with these Terms, the Engagement document applies for that work. Changes to scope must be agreed in writing, and extra work may be charged separately.",
        "Work that touches your ad accounts, websites, data or systems begins only after you give us the access and approvals we need. You can withdraw access at any time.",
      ] },
      { h: "4. AI-assisted work and your responsibilities", p: [
        "We use AI tools to produce and operate parts of our work, with human direction and review. AI output can contain errors, so you agree to review deliverables before you publish, launch or rely on them, and to approve actions that spend money or contact your customers.",
        "You are responsible for the accuracy of the information you give us, for having the rights and permissions to give us access to your accounts, content and data, and for following the rules of the platforms you use (such as Meta, Google and LinkedIn).",
      ] },
      { h: "5. Digital products (Meta Ads Fix Kit)", p: [
        "The Meta Ads Fix Kit is a digital guide sold as a one-time payment at the price shown at checkout (currently INR 199). After Razorpay confirms your payment, the Site shows a page where you can open the kit as a PDF or a phone-friendly page. If the page does not open, you can look up your purchase with the email or phone you used at checkout, or email hello@hublytix.ai.",
        "We grant you a personal, non-exclusive, non-transferable licence to read and use the kit for your own business. You may not resell, share, publish, scrape or redistribute the kit or its files, or use it to build a competing product. All rights in the kit stay with Hublytix.",
        "The kit is educational. Ad results depend on your product, offer, budget, creative, market and the platforms' own rules and changes, so we do not promise any particular outcome.",
      ] },
      { h: "6. Consultation bookings", p: [
        "A paid consultation (currently the INR 249 founding call) is booked by paying through Razorpay and then choosing a time slot on our scheduling page. You will receive a calendar invite with the meeting link. Calls are advisory, based on what you share with us, and are not a guarantee of results. Rescheduling and cancellation are covered in our [[/refunds|Refund and Cancellation Policy]].",
      ] },
      { h: "7. Fees and payments", p: [
        "Prices are shown in Indian rupees (INR) unless we say otherwise, and Engagement fees are set out in the Engagement document. Taxes such as GST are added where applicable and you are responsible for them unless a price states that it includes them.",
        "Payments are processed by Razorpay and are subject to Razorpay's own terms. We do not see or store your card or UPI credentials. A purchase is complete only when Razorpay confirms the payment. We may refuse or cancel orders that look fraudulent or that were priced in error.",
      ] },
      { h: "8. Acceptable use", p: [
        "You agree not to:",
        ["break any law or the rights of others while using the Site or Services;",
         "attempt to bypass payment, access private files, or probe, scan or attack the Site or its servers;",
         "scrape, copy or republish our content or paid materials without permission;",
         "use our Services to send spam, run deceptive or prohibited advertising, or infringe intellectual property or privacy rights;",
         "interfere with the Site's operation or put unreasonable load on it."],
      ] },
      { h: "9. Intellectual property", p: [
        "Hublytix owns the Site, its design, software, brand, templates, methods and the kit. Subject to full payment, deliverables made specifically for you in an Engagement belong to you as set out in the Engagement document, except for our pre-existing tools, templates, prompts, agents and methods, which we keep and license to you for use with the deliverables. Third-party and AI-model components stay under their own licences. We may describe our work generally, without disclosing your confidential information, unless you ask us not to.",
        "You keep your own content and data. You give us permission to use them to deliver the Services.",
      ] },
      { h: "10. Third-party platforms and trademarks", p: [
        "Hublytix is independent and is not affiliated with or endorsed by Meta, Google, Razorpay, Shopify, LinkedIn or any other platform or tool named on the Site. Their names and logos belong to their owners. Platform features, policies and prices change without notice and are outside our control.",
      ] },
      { h: "11. No guarantee of results", p: [
        "Marketing, search visibility, AI citations, ad performance and automation outcomes depend on many factors outside our control. Any estimates, benchmarks or examples are for information only and are not promises of revenue, ranking, citation, saving or any other result.",
      ] },
      { h: "12. Disclaimers", p: [
        "To the fullest extent the law allows, the Site, the kit and the Services are provided \u201cas is\u201d and \u201cas available\u201d, without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose and non-infringement. We do not promise that the Site will be uninterrupted or error free.",
      ] },
      { h: "13. Limitation of liability", p: [
        "To the fullest extent the law allows, Hublytix is not liable for indirect, incidental, special, consequential or punitive losses, or for loss of profit, revenue, data or goodwill. Our total liability arising from these Terms or the Services is limited to the fees you paid to us for the specific product or Engagement giving rise to the claim in the twelve (12) months before the event. Nothing in these Terms limits liability that cannot be limited by law.",
      ] },
      { h: "14. Indemnity", p: [
        "You agree to indemnify Hublytix and its partners and personnel against claims, losses and reasonable costs arising from your breach of these Terms, your misuse of the Services, content or data you give us, or your violation of any law or third-party right.",
      ] },
      { h: "15. Confidentiality", p: [
        "Each party will keep the other's non-public business information confidential, use it only to perform the Engagement, and protect it with reasonable care, except where disclosure is required by law.",
      ] },
      { h: "16. Suspension and termination", p: [
        "We may suspend or end access to the Site, a product or an Engagement if you breach these Terms, do not pay, or use the Services in a way that risks harm to us or others. You may stop using the Services at any time, and Engagements can be ended as set out in their own documents. Sections that by their nature should continue (fees owed, intellectual property, disclaimers, liability, indemnity and governing law) continue after termination.",
      ] },
      { h: "17. Governing law and disputes", p: [
        "These Terms are governed by the laws of India. We encourage you to write to us first at hello@hublytix.ai so we can try to settle any dispute in good faith. Subject to applicable law, the courts at Chennai, Tamil Nadu, India have exclusive jurisdiction over any dispute arising out of or relating to these Terms or the Services.",
      ] },
      { h: "18. Changes and general terms", p: [
        "We may update these Terms. The \u201cLast updated\u201d date shows the current version, and continued use of the Site or Services after a change means you accept it. These Terms, the policies they refer to and any Engagement document are the whole agreement between you and us. If a provision is unenforceable, the rest stays in force. Not enforcing a right is not a waiver. You may not assign these Terms without our consent, and neither party is liable for delay caused by events outside its reasonable control.",
      ] },
      { h: "19. Contact", p: [
        "Questions about these Terms: hello@hublytix.ai, " + ENTITY + ", " + ADDRESS + ".",
      ] },
    ],
  },

  refunds: {
    kicker: "Refund and Cancellation Policy",
    title: "Refund and Cancellation Policy",
    lede: "What happens if you want to cancel, reschedule or ask for money back on a Hublytix product, call or Engagement.",
    sections: [
      { h: "1. Scope", p: [
        "This policy covers payments made to " + ENTITY + " through Razorpay or by invoice for digital products, consultation bookings and service Engagements. It sits alongside our [[/terms|Terms of Service]] and does not limit any right you have under applicable law, including consumer protection law.",
      ] },
      { h: "2. Digital products (Meta Ads Fix Kit)", p: [
        "The kit is a digital product that you can open as soon as your payment is confirmed, so purchases are final and not refundable once the kit has been delivered or opened, except where the law requires.",
        "We will fix the problem or refund you in full if:",
        ["you were charged but could not get access to the kit and we are unable to give you access within a reasonable time after you contact us;",
         "you were charged more than once for the same kit (we refund the extra charges);",
         "the kit you received is materially different from what the product page describes."],
        "Email hello@hublytix.ai within 7 days of payment with the email or phone number used at checkout and, if you have it, the Razorpay payment ID.",
      ] },
      { h: "3. Consultation bookings (founding call)", p: [
        ["Reschedule: you may move your call to another available slot at no cost if you tell us, or use the scheduling link, at least 24 hours before the start time.",
         "Cancel by you: if you cancel at least 24 hours before the call, we refund the payment in full. Cancellations later than that, and missed calls, are not refunded, but we may offer one reschedule at our discretion.",
         "Cancel by us: if we cancel or cannot hold the call, you can choose a new slot or a full refund.",
         "After the call: once the call has taken place, the fee is not refundable except where the law requires."],
      ] },
      { h: "4. Service Engagements", p: [
        "Refunds, cancellation rights, milestone payments and notice periods for Agentic AI Deployment, Full-Service Digital Growth and Design work are set out in the written proposal or statement of work for that Engagement. Where it is silent, fees for work already delivered or started are not refundable, and unused prepaid fees for work not yet started are refunded on written cancellation.",
      ] },
      { h: "5. How refunds are paid", p: [
        "Approved refunds go back to the original payment method through Razorpay. After we approve a refund, banks and payment networks usually take about 5 to 7 business days to show it, and the time can vary by bank. We cannot refund to a different account or method.",
      ] },
      { h: "6. Chargebacks and disputes", p: [
        "If you have a problem with a charge, please email us first at hello@hublytix.ai so we can fix it quickly. If a payment is disputed or charged back, access to the related product may end, and we may share the order records needed to answer the dispute with Razorpay and the banks involved.",
      ] },
      { h: "7. How to ask", p: [
        "Email hello@hublytix.ai with your name, the email or phone used for the payment, the date and amount, and what went wrong. We aim to reply within 2 business days.",
        "Last updated: " + "December 12, 2026" + ". " + ENTITY + ", " + ADDRESS + ".",
      ] },
    ],
  },

  cookies: {
    kicker: "Cookie Policy",
    title: "Cookie Policy",
    lede: "Which cookies and similar technologies hublytix.ai uses, why, and how you can control them.",
    sections: [
      { h: "1. What this covers", p: [
        "Cookies and similar technologies (such as local storage and tracking pixels) are small items stored or read on your device. This policy explains how " + ENTITY + " uses them on hublytix.ai. It forms part of our [[/privacy|Privacy Policy]].",
      ] },
      { h: "2. What we use", p: [
        ["Your choice (essential): hublytix_consent_v1 remembers whether you pressed OK or Opt out. It is kept in local storage and in a cookie for up to 180 days.",
         "Google Analytics 4 (analytics): counts visits and shows which pages are useful. It runs under Google Consent Mode v2, with analytics storage on by default and ad storage, ad user data and ad personalization denied until you accept. You can turn analytics off in the cookie banner.",
         "Meta Pixel (advertising): measures our ads and the pages people reach after clicking them. It starts with consent revoked and sends nothing until you accept. Meta may set cookies such as _fbp and _fbc.",
         "Factors.ai (optional): helps us see which companies visit the Site. It loads only after you press OK in the cookie banner.",
         "Razorpay checkout and TidyCal scheduling: when you reach a payment or booking step, those providers may set their own cookies, which they control."],
      ] },
      { h: "3. Your choices", p: [
        "When you first visit, a cookie banner lets you press OK to accept or Opt out. Your choice is applied straight away and remembered on later visits. To change it, clear the hublytix_consent_v1 entry from your browser's site data for hublytix.ai, and the banner will return, or email hello@hublytix.ai.",
        "You can also block or delete cookies in your browser settings, use Google's Analytics opt-out add-on, or adjust ad settings in your Meta account. Blocking essential storage may stop the banner from remembering your choice.",
      ] },
      { h: "4. Changes and contact", p: [
        "We may update this policy when we change the tools we use. Last updated: December 12, 2026. Questions: hello@hublytix.ai.",
      ] },
    ],
  },
};
