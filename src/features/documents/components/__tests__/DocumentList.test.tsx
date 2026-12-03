import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Document } from "../../../../types/documents";
import { DocumentList } from "../DocumentList";

const rejected: Document = {
  id: "doc-rejected",
  fileName: "id-scan.pdf",
  fileUrl: "https://example.test/id-scan.pdf",
  mimeType: "application/pdf",
  size: 12000,
  uploadedById: "user-1",
  adoptionId: "adoption-1",
  createdAt: "2026-03-18T08:00:00.000Z",
  onChainVerified: false,
  anchorTxHash: null,
  expiresAt: null,
  type: "ID",
  kind: "ID",
  verificationStatus: "REJECTED",
  rejectionReason: "Photo is blurry",
};

const verified: Document = {
  ...rejected,
  id: "doc-verified",
  fileName: "proof-of-address.pdf",
  verificationStatus: "VERIFIED",
  rejectionReason: null,
};

function renderList(documents: Document[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <DocumentList documents={documents} />
    </QueryClientProvider>,
  );
}

describe("DocumentList", () => {
  it("shows the rejection reason and a Replace action for rejected documents", () => {
    renderList([rejected]);

    expect(screen.getByTestId("rejection-reason-doc-rejected")).toHaveTextContent(
      "Photo is blurry",
    );
    expect(screen.getByRole("button", { name: "Replace document doc-rejected" })).toBeInTheDocument();
  });

  it("does not show a rejection reason for verified documents", () => {
    renderList([verified]);

    expect(screen.queryByTestId("rejection-reason-doc-verified")).not.toBeInTheDocument();
  });
});
