import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "hello-inc" });

// Event names used across the company.
export const EV = {
  taskAssigned: "office/task.assigned",
  taskCancelled: "office/task.cancelled",
  ceoApproved: "office/ceo.approved",
  blockchainIdea: "office/idea.blockchain",
  chatMessage: "office/chat.message",
  announcement: "office/announcement",
  legalReview: "office/legal.review",
  hrReview: "office/hr.review",
  gradeOutput: "office/grade.output",
} as const;
