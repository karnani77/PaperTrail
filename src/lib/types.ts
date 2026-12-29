
import type { Service, Stage } from "@prisma/client";
import type { DeadlineStatus } from "./dates";

export type Order = {
  id: number;
  reference: string;
  customerName: string;
  email: string;
  service: Service;
  receivedOn: string;
  stage: Stage;
  stageSince: string;
  neededBy: string | null;
  heldFrom: Stage | null;
  holdReason: string | null;
  dueDate: string;
  deadlineStatus: DeadlineStatus;
};

export type History = {
  id: number;
  orderId: number;
  previousStage: Stage;
  newStage: Stage;
  changedBy: string;
  changedAt: string;
  reason: string | null;
};
