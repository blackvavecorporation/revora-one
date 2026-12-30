// Resolves legal policy templates for the current deployment.
// Known business values (entity name, address, city, email, phone, effective date) are
// filled from src/config/site.config.ts. Anything that still needs the owner's decision
// stays visibly bracketed and is reported in `pendingPlaceholders`.
// No legal text is invented here: the documents remain templates until a qualified
// professional reviews them and the owner supplies the missing facts.

import { business, isConfigured } from "../config/site.config";
import { legalDocs, legalReviewNotice, type LegalDoc, type LegalSection } from "../data/legal";

export type ResolvedLegalDoc = LegalDoc & { pendingPlaceholders: string[] };

type TokenMap = Record<string, string>;

/** Human-readable meaning of each bracketed item, for the "awaiting confirmation" list. */
export const LEGAL_TOKEN_LABELS: Record<string, string> = {
  "REVORA Legal Entity Name": "Registered legal entity name of the business",
  "Registered Address": "Registered office address of the business",
  "Effective date to be added": "Effective date of the policy",
  City: "City whose courts have jurisdiction",
  "Grievance Officer Name": "Name of the Grievance Officer",
  "Email Address": "Contact and grievance email address",
  "Phone Number": "Contact phone number for the Grievance Officer",
  "retention period": "How long enquiry records are kept",
  "number": "Number of days or hours used in the clause (decide per clause)",
  "percentage": "Refund percentage for cancelled bookings",
  "refundable / non-refundable / refundable after deducting [amount]": "Refund rule for late cancellation of a booking",
  "terms to be decided by the business": "Refund terms when a buyer cancels after full payment and before handover",
  "Delivery charges: to be decided by the business.": "Whether vehicle delivery charges apply and how much",
  "delivery areas to be confirmed": "Locations where vehicle delivery is offered",
};

function tokenValues(): TokenMap {
  const values: TokenMap = {};
  if (isConfigured(business.legalEntityName)) values["REVORA Legal Entity Name"] = business.legalEntityName;
  if (isConfigured(business.address)) values["Registered Address"] = business.address;
  if (isConfigured(business.city)) values["City"] = business.city;
  if (isConfigured(business.grievanceOfficerName)) values["Grievance Officer Name"] = business.grievanceOfficerName;
  if (isConfigured(business.grievanceEmail)) values["Email Address"] = business.grievanceEmail;
  if (isConfigured(business.phone)) values["Phone Number"] = business.phone;
  if (isConfigured(business.legalEffectiveDate)) values["Effective date to be added"] = business.legalEffectiveDate;
  return values;
}

/**
 * Replaces known `[Token]` values and brand mentions, while leaving unknown bracketed
 * items visible. Unknown items are protected from the brand replacement so that a token
 * such as `[REVORA Legal Entity Name]` never becomes `[Acme Legal Entity Name]`.
 */
export function resolveLegalText(input: string, values: TokenMap, brandName: string): { text: string; pending: string[] } {
  const pending: string[] = [];
  const protectedTokens: string[] = [];
  let output = "";
  let index = 0;

  while (index < input.length) {
    const start = input.indexOf("[", index);
    if (start === -1) {
      output += input.slice(index);
      break;
    }
    output += input.slice(index, start);
    let depth = 0;
    let end = -1;
    for (let cursor = start; cursor < input.length; cursor += 1) {
      const char = input[cursor];
      if (char === "[") depth += 1;
      else if (char === "]") {
        depth -= 1;
        if (depth === 0) {
          end = cursor;
          break;
        }
      }
    }
    if (end === -1) {
      // Unbalanced bracket: leave the rest of the text untouched.
      output += input.slice(start);
      break;
    }
    const inner = input.slice(start + 1, end).trim();
    const replacement = values[inner];
    if (replacement !== undefined) {
      output += replacement;
    } else {
      if (!pending.includes(inner)) pending.push(inner);
      protectedTokens.push(inner);
      output += `\u0001${protectedTokens.length - 1}\u0002`;
    }
    index = end + 1;
  }

  // Brand mentions ("REVORA", "REVORA's") follow the configured business name.
  output = output.replace(/\bREVORA\b/g, brandName);
  // Restore pending bracketed items.
  output = output.replace(/\u0001(\d+)\u0002/g, (_, position: string) => `[${protectedTokens[Number(position)]}]`);

  return { text: output, pending };
}

function resolveSections(sections: LegalSection[], values: TokenMap, brandName: string, pending: Set<string>): LegalSection[] {
  const collect = (text: string): string => {
    const result = resolveLegalText(text, values, brandName);
    for (const item of result.pending) pending.add(item);
    return result.text;
  };
  return sections.map((section) => ({
    heading: collect(section.heading),
    body: section.body.map(collect),
    ...(section.bullets ? { bullets: section.bullets.map(collect) } : {}),
  }));
}

export function resolveLegalDoc(doc: LegalDoc): ResolvedLegalDoc {
  const values = tokenValues();
  const brandName = business.name;
  const pending = new Set<string>();

  const resolved: ResolvedLegalDoc = {
    ...doc,
    title: resolveLegalText(doc.title, values, brandName).text,
    navLabel: resolveLegalText(doc.navLabel, values, brandName).text,
    description: resolveLegalText(doc.description, values, brandName).text,
    summary: resolveLegalText(doc.summary, values, brandName).text,
    effectiveDate: resolveLegalText(doc.effectiveDate, values, brandName).text,
    sections: resolveSections(doc.sections, values, brandName, pending),
    pendingPlaceholders: [...pending],
  };
  return resolved;
}

export function resolveLegalDocs(): ResolvedLegalDoc[] {
  return legalDocs.map(resolveLegalDoc);
}

/** The review notice with the configured business name. */
export function legalNoticeForDeployment(): string {
  return legalReviewNotice.replace(/\bREVORA\b/g, business.name);
}

/** Lists, per policy, the bracketed facts the business owner still has to confirm. */
export function pendingLegalItems(): { slug: string; title: string; items: { token: string; label: string }[] }[] {
  return resolveLegalDocs().map((doc) => ({
    slug: doc.slug,
    title: doc.title,
    items: doc.pendingPlaceholders.map((token) => ({
      token,
      label: LEGAL_TOKEN_LABELS[token] ?? `Bracketed item: ${token}`,
    })),
  }));
}
