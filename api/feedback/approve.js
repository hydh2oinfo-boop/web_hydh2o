import { moderateFeedbackHandler } from "../_gas.js";

export default async function handler(req, res) {
  return moderateFeedbackHandler(req, res, "APPROVED");
}
