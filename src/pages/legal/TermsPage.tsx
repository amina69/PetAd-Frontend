import { LEGAL_DOCUMENTS } from "../../content/legal";
import { LegalDocumentPage } from "./LegalDocumentPage";

export default function TermsPage() {
  return <LegalDocumentPage document={LEGAL_DOCUMENTS.terms} />;
}
