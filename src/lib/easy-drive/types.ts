export type EasyDrivePhase =
  | "idle"
  | "intro"
  | "discovery"
  | "questions"
  | "safety"
  | "driving";

export type EasyDriveFeedKind = "milestone" | "signal" | "control" | "system";

export type EasyDriveDiscovery = {
  ev6Reason?: string;
  otherVehicles?: string;
  mentionsLease?: boolean;
  competitorLabel?: string;
};

export type EasyDriveControlCommand = {
  id: string;
  type: "nudge" | "say" | "end";
  text: string;
  createdAt: string;
};

export type EasyDriveProfileContent = {
  welcomeLine: string;
  discoveryEv6Prompt: string;
  discoveryOtherPrompt: string;
  dealershipLabel: string;
};

export type EasyDriveContent = {
  vehicle: string;
  profile: EasyDriveProfileContent;
};

export const DEFAULT_EASY_DRIVE_CONTENT: EasyDriveContent = {
  vehicle: "EV6",
  profile: {
    dealershipLabel: "South Dade Kia in Miami",
    welcomeLine:
      "Welcome to South Dade Kia in Miami — great to have you here for the EV6 Easy Drive!",
    discoveryEv6Prompt: "What's got you looking at the EV6?",
    discoveryOtherPrompt: "Have you looked at any other vehicles?",
  },
};

export type EasyDriveSessionRecord = {
  id: string;
  dealerId: string;
  customerId: string | null;
  guestName: string | null;
  vehicle: string;
  status: string;
  phase: string;
  driveMode: string | null;
  discovery: EasyDriveDiscovery | null;
  summary: string | null;
  pendingControls: EasyDriveControlCommand[];
  startedAt: string;
  updatedAt: string;
  endedAt: string | null;
  feed: Array<{
    id: string;
    kind: string;
    label: string;
    key: string;
    at: string;
  }>;
  customer?: {
    id: string;
    firstName: string;
    lastName: string;
    stage: string;
    assignedAdvisor: string;
  } | null;
};

export type IngestEasyDriveEvent = {
  sessionId: string;
  type: "session.start" | "session.update" | "session.end" | "feed";
  dealerId?: string;
  customerId?: string | null;
  guestName?: string | null;
  vehicle?: string;
  phase?: EasyDrivePhase;
  driveMode?: string | null;
  discovery?: EasyDriveDiscovery | null;
  /** Dealer-facing summary text (milestones/signals — not verbatim transcript). */
  summary?: string | null;
  entry?: {
    key?: string;
    kind: EasyDriveFeedKind;
    label: string;
    at?: number;
  };
};
