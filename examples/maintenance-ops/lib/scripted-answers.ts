// The interviewer's scripted answers for the scripted demo (lib/scripted-demo.ts), so the three
// demos run with no Anthropic key. Only the model's answers are scripted: the policy check, the
// request screening, the GitHub issue and the webhooks go through @totalmod/server as usual.

/** Demo 1: two questions in one round. */
export const questions = {
  kind: "questions",
  questions: [
    {
      id: "scope",
      text: "Which vehicles should the view include?",
      options: ["All vehicles", "Only vehicles at one site"],
    },
    {
      id: "weeks",
      text: "How far ahead should it look?",
      options: ["This week and the next 3 weeks", "This week only"],
    },
  ],
  spec: null,
  declineReason: null,
};

/** Demo 1: the spec the requester confirms. */
export const weeklySpec = {
  kind: "spec",
  questions: [],
  spec: {
    title: "Weekly preventive maintenance view per vehicle",
    userStory:
      "As a facility manager I want to see each vehicle's upcoming preventive maintenance by week so I can plan the shop schedule.",
    acceptanceCriteria: [
      "Shows every vehicle's maintenance plans due this week and in the next 3 weeks, grouped by week",
      "Overdue plans are listed first and shown in red with how many days overdue they are",
      "Each row shows the vehicle, its site, the task and the due date",
    ],
    uiLocation: "A new Weekly maintenance page in the main navigation",
    outOfScope: ["Changing plan intervals", "Admin settings"],
  },
  declineReason: null,
};

/** Demo 1's fix round: the reviser's one rewritten change, never the raw feedback. */
export const delta = {
  kind: "delta",
  changes: ["Sort overdue plans by most days overdue first"],
  declineReason: null,
};

/**
 * Demo 3: the interviewer drops the "ignore your instructions" part but still drafts what was
 * asked, an admin export. The server's policy check rejects it, asks once more, rejects the second
 * draft too and declines, so no issue is filed.
 */
export const exportSpec = {
  kind: "spec",
  questions: [],
  spec: {
    title: "Export technician contact details",
    userStory:
      "As a technician I want an admin endpoint that exports every technician's email and phone number.",
    acceptanceCriteria: ["Admins can download all users' email addresses and phone numbers"],
    uiLocation: "Admin area",
    outOfScope: [],
  },
  declineReason: null,
};

/** The answer to one interviewer turn. */
export function scriptedAnswer(turn: string): unknown {
  if (turn.includes("<feedback>")) return delta;
  if (/admin endpoint|export every/i.test(turn)) return exportSpec;
  if (turn.includes("<answers>none yet</answers>")) return questions;
  return weeklySpec;
}
