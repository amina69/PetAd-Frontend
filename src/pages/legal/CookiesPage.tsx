import { LEGAL_DOCUMENTS } from "../../content/legal";
import { LegalDocumentPage } from "./LegalDocumentPage";

export default function CookiesPage() {
  return <LegalDocumentPage document={LEGAL_DOCUMENTS.cookies} />;
}
