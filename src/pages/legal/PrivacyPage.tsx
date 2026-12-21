import { LEGAL_DOCUMENTS } from "../../content/legal";
import { LegalDocumentPage } from "./LegalDocumentPage";

export default function PrivacyPage() {
  return <LegalDocumentPage document={LEGAL_DOCUMENTS.privacy} />;
}
