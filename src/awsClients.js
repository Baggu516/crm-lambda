import { SESClient } from "@aws-sdk/client-ses";
import { SNSClient } from "@aws-sdk/client-sns";
import { env } from "./env.js";

export const sesClient = new SESClient({ region: env.aws.region });
export const snsClient = new SNSClient({ region: env.aws.region });

export function awsCheckerConfigured() {
  return Boolean(env.aws.remindersEnabled && env.aws.snsTopicArn);
}

export function awsEmailSendConfigured() {
  return Boolean(env.aws.remindersEnabled && env.aws.sesFromEmail);
}
