"use server";
import { getClientSubscriptionToken } from "inngest/react";
import { inngest } from "../inngest/client";
import { officeChannel } from "../inngest/channels";

// Scoped token: the browser can only read its own office.
export async function getOfficeToken(taskId: string) {
  return getClientSubscriptionToken(inngest, {
    channel: officeChannel({ taskId }),
    topics: ["events"],
  });
}
