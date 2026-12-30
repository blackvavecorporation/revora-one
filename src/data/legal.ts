// Legal policy content. These documents are structured templates written for an
// Indian automotive marketplace. They MUST be reviewed by a qualified Indian legal
// professional before publication. Bracketed text marks details the business must confirm.

export const legalReviewNotice =
  "This policy is a working template for REVORA. It must be reviewed and approved by a qualified Indian legal professional before it is published. Text in [square brackets] marks details that REVORA must confirm.";

export type LegalSection = {
  heading: string;
  body: string[];
  bullets?: string[];
};

export type LegalDoc = {
  slug: string;
  title: string;
  navLabel: string;
  description: string;
  summary: string;
  effectiveDate: string;
  sections: LegalSection[];
};

const effectiveDate = "[Effective date to be added]";

export const legalDocs: LegalDoc[] = [
  {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    navLabel: "Terms & Conditions",
    description:
      "Terms and conditions for using the REVORA pre-owned car marketplace, including the roles of buyers, sellers and REVORA.",
    summary:
      "These terms set out how you may use the REVORA website and marketplace services, and explain when REVORA acts as an intermediary and when it may act as the seller.",
    effectiveDate,
    sections: [
      {
        heading: "Introduction and Acceptance",
        body: [
          "Welcome to REVORA. These Terms & Conditions govern your access to and use of the REVORA website, mobile pages and related enquiry services (together, the \"Platform\"). The Platform is owned and operated by [REVORA Legal Entity Name], a company registered under the laws of India with its registered office at [Registered Address] (\"REVORA\", \"we\", \"us\" or \"our\").",
          "By accessing the Platform, submitting an enquiry or using any of our services, you agree to be bound by these Terms. If you do not agree, please do not use the Platform.",
        ],
      },
      {
        heading: "Definitions",
        body: ["In these Terms, unless the context requires otherwise:"],
        bullets: [
          "\"Buyer\" means a user who explores listings or submits an enquiry to purchase a pre-owned vehicle.",
          "\"Seller\" means a user who submits vehicle details or a listing enquiry to sell a pre-owned vehicle.",
          "\"Listing\" means the information published on the Platform about a vehicle, including photographs, specifications and price.",
          "\"Marketplace Services\" means the enquiry, coordination and support services that REVORA provides through the Platform.",
          "\"User\" means any person who accesses or uses the Platform.",
        ],
      },
      {
        heading: "Role of REVORA",
        body: [
          "REVORA operates a marketplace that connects Buyers and Sellers of pre-owned vehicles. Unless a Listing or a written agreement expressly states otherwise, REVORA acts only as an intermediary that facilitates enquiries and coordination between Buyers and Sellers. REVORA does not, in that capacity, own the vehicle, take title to it or become a party to the sale contract between the Buyer and the Seller.",
          "In some cases, REVORA may itself sell a vehicle on its own account. Where REVORA is the seller, the Listing will state this clearly, and the sale will be governed by these Terms and any written sale agreement provided for that vehicle.",
          "The Platform currently displays demonstration listings for presentation purposes. These are sample entries and do not offer any vehicle for sale.",
        ],
      },
      {
        heading: "Eligibility and User Responsibilities",
        body: [
          "You must be at least 18 years of age and competent to enter into a contract under the Indian Contract Act, 1872 to use the Marketplace Services. You agree to provide true, accurate and complete information and to keep it up to date.",
          "You are responsible for maintaining the confidentiality of any account credentials and for all activity carried out through your account.",
        ],
      },
      {
        heading: "Vehicle Listings and Information",
        body: [
          "Sellers are responsible for the accuracy of the information they provide about a vehicle, including its manufacturing year, registration details, kilometres driven, ownership history, fuel type, transmission and condition.",
          "Buyers should verify all material details about a vehicle, including its documents, condition and history, before making any payment or taking delivery. Photographs and descriptions are indicative and may not capture every detail of the vehicle's condition.",
          "REVORA aims to present information clearly, but does not warrant that every Listing is accurate, complete or current, except where REVORA is the seller and the sale agreement states otherwise.",
        ],
      },
      {
        heading: "Enquiries, Bookings and Payments",
        body: [
          "Submitting an enquiry through the Platform is free and does not create a binding contract to buy or sell a vehicle. An enquiry is an expression of interest only.",
          "The Platform does not currently collect payments online. Any booking amount, token amount or purchase price is paid directly to the Seller or to REVORA only as agreed in writing for that transaction. Please do not transfer money to any person based only on a Listing without verifying identity, ownership and documents.",
          "Where REVORA introduces a Buyer and a Seller, the commercial terms of the sale are agreed directly between them unless REVORA is the seller or has agreed otherwise in writing.",
          "Applicable taxes and statutory charges will be as stated in the relevant sale or booking confirmation.",
        ],
      },
      {
        heading: "Inspection and Test Drives",
        body: [
          "A visit or test drive is subject to the availability of the vehicle and the Seller's consent. Test drives are at the Buyer's risk, and the Buyer must hold a valid driving licence and follow applicable traffic laws.",
          "Any inspection of a vehicle is carried out by a third party unless REVORA expressly agrees in writing to carry out the inspection. An inspection report reflects the inspector's opinion at the time of inspection and is not a guarantee of future performance.",
        ],
      },
      {
        heading: "Transfer of Ownership and Documentation",
        body: [
          "Transfer of ownership is subject to the Motor Vehicles Act, 1988 and the rules made under it. Timelines for transfer at the Regional Transport Office depend on the authorities and are outside REVORA's control.",
          "Buyers and Sellers are responsible for completing the required transfer formalities, including forms 29 and 30, NOC where applicable, insurance transfer and payment of applicable fees and taxes. REVORA may help coordinate these steps where agreed, but does not provide legal advice.",
        ],
      },
      {
        heading: "Cancellation, Refunds and Disputes",
        body: [
          "Cancellations and refunds are governed by our Refund & Cancellation Policy. Amounts paid to third parties, government authorities or statutory bodies are generally non-refundable unless the law requires otherwise.",
          "Where a dispute arises between a Buyer and a Seller, REVORA may, at its discretion, help facilitate communication. REVORA is not obligated to settle the dispute and does not act as an arbitrator.",
        ],
      },
      {
        heading: "Prohibited Conduct",
        body: ["You agree not to:"],
        bullets: [
          "Provide false, misleading or unlawful information in any Listing or enquiry.",
          "Use the Platform to offer stolen, financed, disputed or illegally modified vehicles.",
          "Attempt to interfere with the security or functioning of the Platform, or scrape its content without written permission.",
          "Use the Platform for any purpose that is unlawful under Indian law.",
        ],
      },
      {
        heading: "Intellectual Property",
        body: [
          "The REVORA name, logo, design, text, graphics and software on the Platform are owned by or licensed to REVORA and are protected by applicable intellectual property laws. You may not reproduce, distribute or use them without our prior written permission, except for your personal, non-commercial use of the Platform.",
        ],
      },
      {
        heading: "Limitation of Liability",
        body: [
          "To the maximum extent permitted by Indian law, REVORA is not liable for any indirect, incidental or consequential loss arising from the use of the Platform or from any transaction between a Buyer and a Seller. Nothing in these Terms limits any liability that cannot be limited under applicable law, including your rights as a consumer under the Consumer Protection Act, 2019.",
        ],
      },
      {
        heading: "Governing Law and Dispute Resolution",
        body: [
          "These Terms are governed by the laws of India. Subject to applicable law, courts at [City] shall have exclusive jurisdiction over disputes arising out of or in connection with these Terms or the Platform.",
        ],
      },
      {
        heading: "Grievance Redressal",
        body: [
          "In accordance with the Consumer Protection (E-Commerce) Rules, 2020 and applicable information technology laws, REVORA has appointed a Grievance Officer. You may contact the Grievance Officer at [Grievance Officer Name], [Email Address], [Phone Number], [Registered Address]. We aim to acknowledge complaints within 48 hours and resolve them within 30 days.",
        ],
      },
      {
        heading: "Changes to These Terms",
        body: [
          "We may update these Terms from time to time. The updated version will be published on this page with a revised effective date. Please review this page periodically.",
        ],
      },
      {
        heading: "Contact",
        body: [
          "For questions about these Terms, contact [REVORA Legal Entity Name] at [Registered Address] or [Email Address]. You can also reach us through the Contact page of this website.",
        ],
      },
    ],
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    navLabel: "Privacy Policy",
    description:
      "How REVORA collects, uses, stores and protects personal information shared through its pre-owned car marketplace.",
    summary:
      "This policy explains what personal information REVORA collects through enquiry forms and website use, how it is used and the rights available to you under Indian data protection law.",
    effectiveDate,
    sections: [
      {
        heading: "Scope",
        body: [
          "This Privacy Policy explains how [REVORA Legal Entity Name] (\"REVORA\", \"we\", \"us\" or \"our\") collects, uses, shares and protects personal information when you use the REVORA website or contact us. It applies to information collected through our enquiry forms, phone calls, emails and your use of the website.",
          "This policy is intended to be read with the Digital Personal Data Protection Act, 2023 and other applicable Indian laws. It will be updated as our practices and the law develop.",
        ],
      },
      {
        heading: "Information We Collect",
        body: ["We collect the information you give us and limited technical information from your use of the website."],
        bullets: [
          "Contact details such as your name, mobile number and email address.",
          "Vehicle details you share when selling or enquiring about a car, including brand, model, year, registration location, kilometres driven, fuel type, transmission and expected price.",
          "Photographs of vehicles that you choose to upload.",
          "Enquiry content, including your message and the category of your enquiry.",
          "Technical information such as your IP address, browser type and pages visited, where this is collected by our hosting provider for security and performance.",
        ],
      },
      {
        heading: "How We Use Your Information",
        body: ["We use your information to:"],
        bullets: [
          "Respond to your enquiry and contact you by phone, email or messaging about it.",
          "Connect you with a Seller or Buyer where that is needed to progress your enquiry.",
          "Understand what services are in demand and improve the website and our services.",
          "Meet legal, tax and regulatory obligations.",
          "Prevent fraud, misuse and security incidents.",
        ],
      },
      {
        heading: "Consent and Legal Basis",
        body: [
          "We process your personal information on the basis of your consent, which you give by submitting an enquiry form or otherwise contacting us. You may withdraw your consent at any time by contacting us. Withdrawal does not affect processing carried out before the withdrawal.",
          "Where sharing your details with a Seller or Buyer is necessary to progress an enquiry, we will tell you before sharing.",
        ],
      },
      {
        heading: "Sharing of Information",
        body: ["We do not sell your personal information. We may share it with:"],
        bullets: [
          "A Seller or Buyer, to the extent needed to respond to your enquiry about a vehicle.",
          "Service providers who help us run the website and communications, such as hosting and email providers, under appropriate confidentiality obligations.",
          "Government authorities or courts where required by law or to protect our legal rights.",
          "A successor entity in the event of a merger, acquisition or reorganisation, subject to this policy.",
        ],
      },
      {
        heading: "Cookies and Similar Technologies",
        body: [
          "We use only the cookies needed for the website to work, unless we tell you otherwise. Our Cookie Policy explains what cookies are and how you can manage them.",
        ],
      },
      {
        heading: "Data Security",
        body: [
          "We use reasonable technical and organisational measures to protect your information, including restricted access and secure transmission of form data. No method of transmission or storage is completely secure, and we cannot guarantee absolute security.",
        ],
      },
      {
        heading: "Data Retention",
        body: [
          "We keep your information only for as long as it is needed for the purpose for which it was collected, or as required by law. Enquiry records are kept for up to [retention period] unless a longer period is required for an ongoing transaction or legal obligation.",
        ],
      },
      {
        heading: "Your Rights",
        body: ["Subject to applicable law, you may:"],
        bullets: [
          "Access the personal information we hold about you.",
          "Ask us to correct or update inaccurate information.",
          "Ask us to erase information that is no longer needed, subject to legal retention requirements.",
          "Withdraw consent or object to certain processing.",
          "Nominate a person to exercise your rights in the event of death or incapacity.",
          "Raise a grievance with us using the contact details below.",
        ],
      },
      {
        heading: "Children's Data",
        body: [
          "The Platform is not intended for persons under 18 years of age. We do not knowingly collect personal information from children. If you believe a child has shared information with us, please contact us so that we can delete it.",
        ],
      },
      {
        heading: "Third-Party Links",
        body: [
          "The website may link to third-party websites. We are not responsible for their privacy practices, and we encourage you to read their privacy policies.",
        ],
      },
      {
        heading: "Changes to This Policy",
        body: [
          "We may update this Privacy Policy from time to time. The updated version will be published on this page with a revised effective date.",
        ],
      },
      {
        heading: "Contact and Grievance Officer",
        body: [
          "For privacy requests or complaints, contact our Grievance Officer at [Grievance Officer Name], [Email Address], [Phone Number], [Registered Address]. If you are not satisfied with our response, you may approach the Data Protection Board of India or another authority established under applicable law.",
        ],
      },
    ],
  },
  {
    slug: "refund-cancellation-policy",
    title: "Refund & Cancellation Policy",
    navLabel: "Refund & Cancellation Policy",
    description:
      "How REVORA handles cancellations and refunds for enquiries, booking amounts and pre-owned vehicle purchases.",
    summary:
      "This policy explains when cancellations and refunds apply, how refunds are processed and which amounts are not refundable. Bracketed terms must be approved by the business before publication.",
    effectiveDate,
    sections: [
      {
        heading: "Scope",
        body: [
          "This Refund & Cancellation Policy applies to enquiries, booking amounts and vehicle purchases facilitated through REVORA. REVORA's approved refund terms are not yet finalised; the bracketed items below must be decided by the business and confirmed by legal counsel before this policy is published.",
        ],
      },
      {
        heading: "Enquiries Are Free",
        body: [
          "Submitting an enquiry through the REVORA website is free. The website does not collect any payment online, so no cancellation or refund question arises for an enquiry submitted through the forms on this website.",
        ],
      },
      {
        heading: "Booking or Token Amounts",
        body: [
          "Where a Buyer pays a booking or token amount to reserve a vehicle, the terms of that payment will be stated in the booking confirmation shared with the Buyer. Unless the booking confirmation says otherwise:",
        ],
        bullets: [
          "If the Buyer cancels before [number] days from the booking date, [percentage]% of the booking amount will be refunded.",
          "If the Buyer cancels within [number] days of the scheduled handover, the booking amount will be [refundable / non-refundable / refundable after deducting [amount]].",
          "If the vehicle is found to have a material discrepancy from the Listing that was not disclosed, the booking amount will be refunded in full.",
          "If the Seller or REVORA cancels the booking for reasons other than the Buyer's default, the booking amount will be refunded in full.",
        ],
      },
      {
        heading: "Cancellation of a Vehicle Purchase",
        body: [
          "Once a sale is completed and the vehicle is handed over, the purchase cannot generally be cancelled, except where the law provides otherwise or a written sale agreement states different terms.",
          "If the Buyer cancels after paying the full price but before handover, [terms to be decided by the business]. If registration has already been transferred to the Buyer, cancellation is not possible and the Buyer must deal with the vehicle as its owner.",
        ],
      },
      {
        heading: "Failed or Duplicate Payments",
        body: [
          "If a payment fails but an amount is debited, or a duplicate payment is made, the amount will be refunded to the original payment method once the payment provider confirms the error. This usually takes [number] working days after confirmation.",
        ],
      },
      {
        heading: "Refund Process and Timelines",
        body: [
          "Approved refunds are made only by bank transfer or to the original payment method. Refunds are usually processed within [number] working days from the date of approval, subject to bank and payment provider timelines. Refunds may be delayed where the Buyer has not provided correct bank details or where verification is pending.",
        ],
      },
      {
        heading: "Non-Refundable Amounts",
        body: ["Unless required otherwise by law, the following amounts are not refundable:"],
        bullets: [
          "Statutory fees, taxes, registration charges and RTO fees already paid to government authorities.",
          "Insurance premiums already paid to an insurer.",
          "Documentation or service charges that have already been incurred, as stated in the relevant confirmation.",
          "Any third-party inspection charges, which are paid to the inspector.",
        ],
      },
      {
        heading: "How to Request a Cancellation or Refund",
        body: [
          "To request a cancellation or refund, contact us through the Contact page or write to [Email Address] with your name, mobile number, vehicle details and the reason for the request. Please keep your payment receipt and booking confirmation ready.",
        ],
      },
      {
        heading: "Disputes and Changes",
        body: [
          "If you disagree with a decision on your refund request, you may raise a grievance with our Grievance Officer at [Email Address]. This policy may be updated from time to time, and the current version will always be available on this page.",
        ],
      },
    ],
  },
  {
    slug: "shipping-delivery-policy",
    title: "Shipping & Delivery Policy",
    navLabel: "Shipping & Delivery Policy",
    description:
      "How pre-owned vehicles and documents are handed over or delivered, and what buyers should expect from REVORA.",
    summary:
      "This policy explains how vehicle handover, vehicle delivery (where arranged) and document handover work for purchases through REVORA.",
    effectiveDate,
    sections: [
      {
        heading: "Scope",
        body: [
          "This Shipping & Delivery Policy applies to the handover or delivery of pre-owned vehicles and related documents for purchases facilitated through REVORA. REVORA does not run a courier or logistics network of its own. The bracketed details below must be confirmed by the business before this policy is published.",
        ],
      },
      {
        heading: "Vehicle Handover (Self-Pickup)",
        body: [
          "Unless another arrangement is agreed in writing, a purchased vehicle is handed over to the Buyer at the location stated in the Listing or the sale confirmation. The Buyer or an authorised representative must be present for the handover.",
          "At handover, the Buyer is expected to inspect the vehicle, verify the keys, documents and accessories, and sign the handover acknowledgement.",
        ],
      },
      {
        heading: "Vehicle Delivery (Where Arranged)",
        body: [
          "Where the Buyer requests delivery of the vehicle to another location and REVORA agrees in writing, the following terms apply unless otherwise stated in the written confirmation:",
        ],
        bullets: [
          "Delivery charges, if any, will be quoted in writing and must be paid before delivery is arranged. [Delivery charges: to be decided by the business.]",
          "Delivery timelines given are estimates. Traffic, weather, transport availability and road conditions can cause delays.",
          "Risk in the vehicle passes to the Buyer on handover at the pickup location or, where delivery is arranged, as stated in the written delivery confirmation.",
          "The vehicle must be inspected at the time of delivery. Any visible damage must be noted on the delivery receipt and reported to us within [number] hours.",
        ],
      },
      {
        heading: "Document Handover",
        body: [
          "Original documents available with the vehicle, such as the registration certificate, insurance copy and service records, are handed over with the vehicle. Digital copies may be shared by email or messaging for convenience only; they do not replace the originals.",
          "Ownership transfer at the Regional Transport Office is a separate statutory process. Timelines depend on the RTO and are not guaranteed by REVORA.",
        ],
      },
      {
        heading: "Inspection at Handover",
        body: [
          "Buyers should inspect the vehicle thoroughly at handover, including the body, tyres, interiors, warning lights and documents. Any concern should be raised before signing the handover acknowledgement and before the vehicle leaves the location.",
        ],
      },
      {
        heading: "Delays and Force Majeure",
        body: [
          "REVORA is not responsible for delays caused by events beyond its reasonable control, including natural events, strikes, transport disruptions, government orders or RTO processing delays. We will keep the Buyer informed of any material delay.",
        ],
      },
      {
        heading: "Delivery Areas",
        body: [
          "Vehicle delivery, where offered, is available only in locations that REVORA confirms in writing. The current delivery areas are [delivery areas to be confirmed].",
        ],
      },
      {
        heading: "Contact",
        body: [
          "For questions about handover, delivery or documents, contact us through the Contact page or write to [Email Address] with your name, booking reference and vehicle details.",
        ],
      },
    ],
  },
  {
    slug: "disclaimer",
    title: "Disclaimer",
    navLabel: "Disclaimer",
    description:
      "Important information about the content, demonstration inventory and limitations of the REVORA website.",
    summary:
      "This disclaimer explains the limits of the information on the REVORA website, including that the current inventory is demonstration data and that no warranty or guaranteed valuation is offered.",
    effectiveDate,
    sections: [
      {
        heading: "General Information Only",
        body: [
          "The content on the REVORA website is provided for general information about REVORA, its services and pre-owned cars in India. It is not professional, legal, financial, insurance or tax advice. Please consult a qualified professional before making decisions that require such advice.",
        ],
      },
      {
        heading: "Demonstration Inventory",
        body: [
          "The vehicle listings currently shown on this website are sample entries created for demonstration. They are not vehicles available for sale, and any prices, kilometre readings, locations, ownership details or specifications shown are illustrative only. Enquiries submitted about demonstration listings are sample enquiries.",
        ],
      },
      {
        heading: "No Warranty or Guarantee",
        body: [
          "Unless expressly stated in a written sale agreement, pre-owned vehicles are sold on an as-is-where-is basis. REVORA does not certify, inspect, guarantee or warrant any vehicle unless it has expressly agreed to do so in writing for a specific vehicle. Any statement about a vehicle's condition, history or service record comes from the Seller or a third-party professional and should be verified by the Buyer.",
        ],
      },
      {
        heading: "Valuation Enquiries",
        body: [
          "A valuation enquiry is a discussion, not an offer. REVORA does not provide an automatic online valuation, and no price discussed is binding until it is confirmed in writing as part of a sale agreement.",
        ],
      },
      {
        heading: "Third-Party Information and Links",
        body: [
          "The website may contain information provided by Sellers or third parties and links to external websites. REVORA does not control and is not responsible for the accuracy, content or privacy practices of third-party information or websites.",
        ],
      },
      {
        heading: "Limitation of Liability",
        body: [
          "To the maximum extent permitted by Indian law, REVORA is not liable for any loss or damage arising from reliance on the content of this website. Nothing in this disclaimer limits liability that cannot be limited under applicable law, including rights available under the Consumer Protection Act, 2019.",
        ],
      },
      {
        heading: "Changes and Contact",
        body: [
          "We may update this disclaimer from time to time. For questions, contact [REVORA Legal Entity Name] at [Email Address] or through the Contact page.",
        ],
      },
    ],
  },
  {
    slug: "cookie-policy",
    title: "Cookie Policy",
    navLabel: "Cookie Policy",
    description:
      "What cookies are, which cookies the REVORA website uses and how you can manage them.",
    summary:
      "This policy explains how REVORA uses cookies and similar technologies on its website and how you can control them in your browser.",
    effectiveDate,
    sections: [
      {
        heading: "What Are Cookies",
        body: [
          "Cookies are small text files placed on your device when you visit a website. They help a website work correctly, remember your preferences or understand how visitors use the site. Similar technologies include local storage and pixels.",
        ],
      },
      {
        heading: "Cookies We Use",
        body: [
          "This website is designed to use only the cookies and storage that are needed for it to function. As currently configured, REVORA does not use advertising cookies, and does not run analytics or tracking tools on this website.",
        ],
        bullets: [
          "Strictly necessary cookies: used to keep the website secure and to make basic features work. These cannot usually be switched off.",
          "Optional analytics or marketing cookies: not currently used. If we add them in the future, we will update this policy and ask for your consent where required by law.",
        ],
      },
      {
        heading: "Third-Party Cookies",
        body: [
          "If the website embeds third-party content, such as a map, the third party may set its own cookies. REVORA does not control those cookies. Please review the third party's cookie and privacy notices for details.",
        ],
      },
      {
        heading: "Managing Cookies",
        body: [
          "You can control or delete cookies through your browser settings. Most browsers let you block cookies or set preferences for specific websites. Blocking strictly necessary cookies may affect how parts of the website work.",
        ],
      },
      {
        heading: "Updates and Contact",
        body: [
          "We may update this Cookie Policy from time to time. Questions can be sent to [Email Address] or through the Contact page.",
        ],
      },
    ],
  },
];
