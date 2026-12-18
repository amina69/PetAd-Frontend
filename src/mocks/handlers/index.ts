import { escrowHandlers } from "./escrow";
import { statusHandlers } from "./status";
import { approvalHandlers } from "./approval";
import { disputeHandlers } from "./dispute";
import { notifyHandlers } from "./notify";
import { filesHandlers } from "./files";
import { adoptionHandlers } from "./adoption";
import { custodyHandlers } from "./custody";
import { authHandlers } from "./auth";
import { listingsHandlers } from "./listings";
import { messageHandlers } from "./messages";
import { flagHandlers } from "./flags";
import { profileHandlers } from "./profile";

/**
 * All MSW request handlers, combined from every domain module.
 * Import this array into `browser.ts` and `server.ts`.
 */
export const handlers = [
	...authHandlers,
	...escrowHandlers,
	...statusHandlers,
	...approvalHandlers,
	...disputeHandlers,
	...notifyHandlers,
	...filesHandlers,
	...adoptionHandlers,
	...custodyHandlers,
	...listingsHandlers,
	...messageHandlers,
	...flagHandlers,
	...profileHandlers,
];
